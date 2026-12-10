import crypto from 'crypto';
import { getDb } from '../db/schema.js';
import { env, getActiveAIMode } from '../config/env.js';
import { compareImageAnalyses, runImageDetective } from './imageDetective.js';
import { runDescriptionDetective } from './descriptionDetective.js';
import { runLocationTimeInvestigator } from './locationTimeInvestigator.js';
import { dispatchNotification, recordStatusHistory } from './notificationRecoveryAgent.js';

export interface MatchingWeights {
  image: number;
  description: number;
  attributes: number;
  location: number;
  time: number;
}

export function getMatchingWeights(): MatchingWeights {
  const db = getDb();
  const row = db.prepare(`SELECT value FROM app_settings WHERE key = 'matching_weights'`).get() as { value: string } | undefined;
  if (row) {
    try {
      return JSON.parse(row.value);
    } catch {
      // use env defaults
    }
  }
  return env.weights;
}

function classifyScore(score: number): string {
  if (score >= 85) return 'Strong potential match';
  if (score >= 65) return 'Possible match';
  if (score >= 40) return 'Weak potential match';
  return 'Low relevance';
}

function logAgentStep(params: {
  investigationId: string;
  matchId?: string | null;
  agentName: string;
  task: string;
  status: string;
  findings: string;
  durationMs: number;
}) {
  const db = getDb();
  db.prepare(`
    INSERT INTO agent_activity (id, investigation_id, match_id, agent_name, current_task, processing_status, findings, execution_mode, duration_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `act-${crypto.randomUUID().slice(0, 10)}`,
    params.investigationId,
    params.matchId || null,
    params.agentName,
    params.task,
    params.status,
    params.findings,
    getActiveAIMode(),
    params.durationMs
  );
}

/**
 * Smart Duplicate Detection: checks if a user already has a very similar active report.
 */
export function detectPotentialDuplicates(params: {
  type: 'lost' | 'found';
  itemName: string;
  category: string;
  locationName: string;
  date: string;
}): Array<{ id: string; item_name: string; location_name: string; date: string }> {
  const db = getDb();
  const table = params.type === 'lost' ? 'lost_items' : 'found_items';
  const dateCol = params.type === 'lost' ? 'date_lost' : 'date_found';
  const rows = db.prepare(`SELECT id, item_name, location_name, ${dateCol} as date FROM ${table} WHERE category = ? AND status != 'RECOVERED'`).all(params.category) as any[];

  const needle = params.itemName.toLowerCase();
  return rows.filter((r) => {
    const existing = r.item_name.toLowerCase();
    const sameName = existing.includes(needle) || needle.includes(existing);
    const sameLoc = r.location_name.toLowerCase() === params.locationName.toLowerCase();
    return sameName && sameLoc;
  });
}

/**
 * CENTRAL INTELLIGENT MATCHING ENGINE
 * Coordinates all 5 specialised agents whenever a new lost or found report is submitted.
 */
export async function runMatchingPipelineForItem(params: {
  sourceType: 'lost' | 'found';
  itemId: string;
  triggeredByUserId: string;
}): Promise<{ investigationId: string; matchesCreated: number; topMatchScore: number }> {
  const db = getDb();
  const investigationId = `inv-${crypto.randomUUID().slice(0, 10)}`;
  const weights = getMatchingWeights();
  const totalWeight = weights.image + weights.description + weights.attributes + weights.location + weights.time || 100;

  const sourceTable = params.sourceType === 'lost' ? 'lost_items' : 'found_items';
  const targetTable = params.sourceType === 'lost' ? 'found_items' : 'lost_items';
  const sourceItem = db.prepare(`SELECT * FROM ${sourceTable} WHERE id = ?`).get(params.itemId) as any;
  if (!sourceItem) {
    return { investigationId, matchesCreated: 0, topMatchScore: 0 };
  }

  // Ensure Image Detective has analysed the source item's primary image
  const tImgStart = Date.now();
  const sourceImg = db.prepare(`SELECT * FROM item_images WHERE ${params.sourceType}_item_id = ? LIMIT 1`).get(params.itemId) as any;
  let sourceAnalysis = db.prepare(`SELECT * FROM image_analysis WHERE item_type = ? AND item_id = ? LIMIT 1`).get(params.sourceType, params.itemId) as any;

  if (!sourceAnalysis) {
    const analysis = await runImageDetective({
      imageUrl: sourceImg?.image_url,
      itemName: sourceItem.item_name,
      category: sourceItem.category,
      description: sourceItem.description,
      brand: sourceItem.brand,
      colour: sourceItem.colour,
      features: sourceItem.model_or_features || sourceItem.distinctive_features,
    });
    if (sourceImg) {
      db.prepare(`
        INSERT INTO image_analysis (id, image_id, item_type, item_id, primary_object, predicted_category, detected_colours, detected_brand, visual_features, structured_description, embedding_vector, analysis_mode, confidence)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `ana-${crypto.randomUUID().slice(0, 10)}`,
        sourceImg.id,
        params.sourceType,
        params.itemId,
        analysis.primary_object,
        analysis.predicted_category,
        JSON.stringify(analysis.detected_colours),
        analysis.detected_brand,
        JSON.stringify(analysis.visual_features),
        analysis.structured_description,
        JSON.stringify(analysis.embedding_vector),
        analysis.analysis_mode,
        analysis.confidence
      );
      sourceAnalysis = {
        ...analysis,
        detected_colours: JSON.stringify(analysis.detected_colours),
        visual_features: JSON.stringify(analysis.visual_features),
        embedding_vector: JSON.stringify(analysis.embedding_vector),
      };
    }
  }

  logAgentStep({
    investigationId,
    agentName: 'Image Detective',
    task: `Analysing ${params.sourceType} item visual profile: ${sourceItem.item_name}`,
    status: 'completed',
    findings: `Identified ${sourceItem.category} (${sourceItem.colour || 'unspecified colour'})`,
    durationMs: Math.max(25, Date.now() - tImgStart),
  });

  // STEP 1: Retrieve candidate opposite-type reports (not yet RECOVERED)
  const candidates = db.prepare(`SELECT * FROM ${targetTable} WHERE status != 'RECOVERED'`).all() as any[];

  let matchesCreated = 0;
  let topMatchScore = 0;
  let bestMatchId: string | null = null;
  let bestCandidate: any = null;

  const tDescStart = Date.now();
  for (const candidate of candidates) {
    const lost = params.sourceType === 'lost' ? sourceItem : candidate;
    const found = params.sourceType === 'found' ? sourceItem : candidate;

    // Image comparison
    const lostAnaRow = db.prepare(`SELECT * FROM image_analysis WHERE item_type = 'lost' AND item_id = ? LIMIT 1`).get(lost.id) as any;
    const foundAnaRow = db.prepare(`SELECT * FROM image_analysis WHERE item_type = 'found' AND item_id = ? LIMIT 1`).get(found.id) as any;

    const parseAna = (row: any, item: any) => ({
      primary_object: row?.primary_object || item.item_name,
      predicted_category: row?.predicted_category || item.category,
      detected_colours: row ? JSON.parse(row.detected_colours || '[]') : [item.colour].filter(Boolean),
      detected_brand: row?.detected_brand || item.brand,
      visual_features: row ? JSON.parse(row.visual_features || '[]') : [],
      embedding_vector: row?.embedding_vector ? JSON.parse(row.embedding_vector) : [],
    });

    const imgComp = compareImageAnalyses(parseAna(lostAnaRow, lost), parseAna(foundAnaRow, found));
    const descComp = runDescriptionDetective(lost, found);
    const locTime = runLocationTimeInvestigator({
      lostLocation: lost.location_name,
      foundLocation: found.location_name,
      lostDate: lost.date_lost,
      lostTime: lost.time_lost,
      foundDate: found.date_found,
      foundTime: found.time_found,
    });

    const overall =
      (imgComp.score * weights.image +
        descComp.score * weights.description +
        descComp.attributeScore * weights.attributes +
        locTime.locationScore * weights.location +
        locTime.timeScore * weights.time) /
      totalWeight;

    const roundedOverall = Math.round(overall * 10) / 10;
    if (roundedOverall < 40) continue; // Low relevance threshold

    const matchCategory = classifyScore(roundedOverall);
    const conflicting = [...descComp.conflictingAttributes];
    if (locTime.hasDiscrepancy) {
      conflicting.push(`Location/Time discrepancy: ${locTime.explanation}`);
    }
    const matching = [...descComp.matchingAttributes, ...imgComp.notes];

    const fullExplanation = `${descComp.explanation} Visual analysis scored ${imgComp.score}%. Context: ${locTime.explanation}`;

    const matchId = `match-${crypto.randomUUID().slice(0, 10)}`;
    const existing = db.prepare(`SELECT id FROM ai_matches WHERE lost_item_id = ? AND found_item_id = ?`).get(lost.id, found.id) as { id: string } | undefined;

    if (!existing) {
      db.prepare(`
        INSERT INTO ai_matches (id, lost_item_id, found_item_id, overall_score, image_score, description_score, attribute_score, location_score, time_score, match_category, explanation, matching_attributes, conflicting_attributes, ai_mode, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MATCH IDENTIFIED')
      `).run(
        matchId,
        lost.id,
        found.id,
        roundedOverall,
        imgComp.score,
        descComp.score,
        descComp.attributeScore,
        locTime.locationScore,
        locTime.timeScore,
        matchCategory,
        fullExplanation,
        JSON.stringify([...new Set(matching)]),
        JSON.stringify([...new Set(conflicting)]),
        getActiveAIMode()
      );
      matchesCreated++;
      if (roundedOverall > topMatchScore) {
        topMatchScore = roundedOverall;
        bestMatchId = matchId;
        bestCandidate = { lost, found, roundedOverall };
      }
    }
  }

  logAgentStep({
    investigationId,
    matchId: bestMatchId,
    agentName: 'Description Detective',
    task: `Evaluated ${candidates.length} candidate reports for semantic similarity`,
    status: 'completed',
    findings: matchesCreated > 0 ? `Identified ${matchesCreated} potential match(es); top score ${topMatchScore}%` : 'No strong semantic matches above 40% threshold yet',
    durationMs: Math.max(18, Date.now() - tDescStart),
  });

  logAgentStep({
    investigationId,
    matchId: bestMatchId,
    agentName: 'Location & Time Investigator',
    task: `Cross-checked campus proximity & timeline around ${sourceItem.location_name}`,
    status: 'completed',
    findings: bestCandidate ? `Top candidate contextualized (${bestCandidate.lost.location_name} vs ${bestCandidate.found.location_name})` : 'Indexed location & timestamp for future incoming reports',
    durationMs: 22,
  });

  if (bestMatchId && bestCandidate && topMatchScore >= 65) {
    // Update statuses & notify lost item owner
    db.prepare(`UPDATE lost_items SET status = 'MATCH IDENTIFIED', updated_at = datetime('now') WHERE id = ? AND status = 'LOST'`).run(bestCandidate.lost.id);
    db.prepare(`UPDATE found_items SET status = 'MATCH IDENTIFIED', updated_at = datetime('now') WHERE id = ? AND status = 'FOUND'`).run(bestCandidate.found.id);

    recordStatusHistory({
      entityType: 'lost_item',
      entityId: bestCandidate.lost.id,
      previousStatus: 'LOST',
      newStatus: 'MATCH IDENTIFIED',
      changedBy: params.triggeredByUserId,
      notes: `AI Matching Engine identified ${topMatchScore}% match (${bestMatchId})`,
    });

    logAgentStep({
      investigationId,
      matchId: bestMatchId,
      agentName: 'Ownership Verification Agent',
      task: 'Ready to generate confidential verification challenge',
      status: 'completed',
      findings: 'Match qualifies for ownership verification workflow',
      durationMs: 14,
    });

    await dispatchNotification({
      userId: bestCandidate.lost.user_id,
      title: `Potential Match Found (${topMatchScore}%)`,
      message: `Our AI Detective found a ${topMatchScore}% potential match for "${bestCandidate.lost.item_name}". Review and verify ownership.`,
      type: 'match_identified',
      linkUrl: `/matches/${bestMatchId}`,
    });

    logAgentStep({
      investigationId,
      matchId: bestMatchId,
      agentName: 'Notification & Recovery Agent',
      task: 'Notifying lost-item reporter with secure match link',
      status: 'completed',
      findings: `Notification dispatched to item owner`,
      durationMs: 19,
    });
  }

  return { investigationId, matchesCreated, topMatchScore };
}

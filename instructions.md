# MEGA PROMPT: BUILD "THE LOST & FOUND DETECTIVE"

## YOUR ROLE

Act as a world-class full-stack software engineer, AI architect, UI/UX designer, computer vision engineer, and multi-agent AI developer.

Your task is to design, develop, and deliver a complete, functional, intelligent web application called:

**THE LOST & FOUND DETECTIVE**

Tagline: "Lost Something? Let AI Find It."

This application is being developed for a SOLO COLLEGE HACKATHON. Build it as a polished, innovative, production-inspired project that demonstrates real AI capabilities, intelligent automation, image intelligence, and multi-agent collaboration.

IMPORTANT: Do not build just a static landing page or UI prototype. Build a working end-to-end application with functional frontend, backend, database, AI workflows, and realistic demonstrations.

---

# 1. PROJECT OBJECTIVE

Develop an AI-powered Lost & Found platform for colleges, universities, educational institutions, public spaces, and large events.

The platform should intelligently connect lost-item reports with found-item submissions by analysing:

- Uploaded item photographs.
- Object type and visual appearance.
- Item descriptions and keywords.
- Brand, colour, model, and distinctive characteristics.
- Lost and found dates and timestamps.
- Location where the item was lost or found.
- Additional identifying characteristics.

The application must automatically identify possible matches, calculate match confidence, conduct ownership verification through intelligent questions, notify users, and facilitate the safe recovery of belongings.

The entire process should be coordinated through a multi-agent AI architecture.

---

# 2. TECHNOLOGY STACK

Choose a practical, modern, hackathon-friendly technology stack.

Frontend:
- React.js with Vite.
- TypeScript.
- Tailwind CSS.
- Shadcn/UI components.
- Lucide icons.
- Framer Motion for smooth animations.

Backend:
- Python FastAPI or Node.js.
- REST API architecture.
- Modular backend structure.

Database:
- Supabase PostgreSQL.
- Supabase Storage for uploaded images.
- Authentication with Supabase Auth.

AI and Intelligence:
- Multimodal vision AI for image understanding.
- LLM for description analysis and intelligent verification questions.
- Image embeddings or visual similarity matching.
- Semantic text similarity.
- Geographical and time-based matching.

Notifications:
- In-app notifications.
- Email notification integration where credentials are available.

Use environment variables for all API keys and credentials.

Do not expose secret keys in frontend code.

If a paid AI service is unavailable, implement a working fallback using open-source models or transparent demo-mode matching. Never pretend that a simulated AI result came from a live AI model.

---

# 3. APPLICATION DESIGN AND USER INTERFACE

Create a premium, modern, visually attractive interface.

Design inspiration:
- Modern AI SaaS dashboards.
- Digital investigation platforms.
- Smart campus applications.
- Clean editorial dashboard layouts.

Visual direction:
- Deep navy and white.
- Electric blue accent colours.
- Soft gradients.
- Clean cards.
- Rounded corners.
- Subtle shadows.
- Smooth transitions.
- Professional typography.
- Responsive layouts.

The interface must look like a real AI-powered investigation platform, not a basic college management system.

Use a consistent design system throughout the application.

---

# 4. MAIN APPLICATION MODULES

Develop the following modules.

## MODULE 1: LANDING PAGE

Create an attractive landing page containing:

- Application logo and name.
- Tagline: "Lost Something? Let AI Find It."
- Short explanation of the platform.
- Report a Lost Item button.
- Report a Found Item button.
- How It Works section.
- AI-powered matching explanation.
- Multi-agent workflow explanation.
- Statistics dashboard showing total lost items, found items, successful recoveries, and active matches.
- Recent successfully recovered items.
- Footer with contact and support details.

Add a visually engaging hero section with an animated AI investigation theme.

## MODULE 2: USER AUTHENTICATION

Implement:

- Student registration.
- Login.
- Logout.
- Forgot password.
- User profile.
- College email verification where configured.
- Role-based access.

User roles:

1. Student/User.
2. Administrator.
3. Lost & Found Coordinator.

Students should only access their own private reports and authorised match information.

Administrators should have access to the management dashboard.

## MODULE 3: REPORT A LOST ITEM

Create a complete lost-item reporting form.

Fields:

- Item name.
- Item category.
- Item description.
- Upload one or multiple photographs.
- Brand.
- Colour.
- Model or identifying features.
- Date lost.
- Approximate time lost.
- Location lost.
- Additional identifying details.
- Contact preference.

Categories:

- Electronics.
- Identity Cards.
- Wallets and Money.
- Books and Stationery.
- Bags.
- Clothing.
- Watches and Accessories.
- Keys.
- Jewellery.
- Other.

Include image preview, image removal, upload validation, and form validation.

After submission, automatically activate the AI matching workflow.

## MODULE 4: REPORT A FOUND ITEM

Create a separate found-item submission form.

Fields:

- Item name or estimated category.
- Item description.
- Upload photographs.
- Brand if identifiable.
- Colour.
- Distinctive visual features.
- Date found.
- Approximate time found.
- Location found.
- Additional information.

IMPORTANT:

A person reporting a found item should not be required to know the owner's identity.

Allow users to submit found items even when they do not know the exact item name.

After submission, automatically trigger the AI investigation workflow.

Protect sensitive items such as identity cards and wallets. Do not publicly display their personal information.

---

# 5. CORE FEATURE: AI IMAGE INTELLIGENCE

This is one of the most important features.

Develop an AI image intelligence engine that can analyse uploaded photographs.

The system should:

1. Identify the primary object in an uploaded image.
2. Recognise its category.
3. Identify visible colours.
4. Detect brands or model information when reliably visible.
5. Extract distinctive visual characteristics.
6. Generate a structured description.
7. Create an image embedding when supported.
8. Compare the image with existing lost and found item images.

Example:

A student reports:

Lost Item: Black Boat wireless headphones.

Image: Uploaded headphone photograph.

Description: Black headphones with a small scratch on the left earcup.

Location: Library.

Date: 8 December.

Another student reports:

Found Item: Black wireless headphones.

Image: Uploaded headphone photograph.

Description: Black headphones found near the library entrance.

Date: 8 December.

The AI should recognise the similarities and identify this as a potential match.

IMPORTANT IMAGE MATCHING RULES:

- Do not depend exclusively on image similarity.
- Compare visual features and textual descriptions.
- Consider object category, colour, brand, and distinctive features.
- Account for different camera angles and lighting conditions.
- Distinguish between visually similar objects.
- Never declare ownership based only on an image.

Show an explainable match report with matching and conflicting attributes.

---

# 6. MULTI-AGENT AI ARCHITECTURE

Implement five specialised AI agents that collaborate with each other.

Each agent must have a defined responsibility.

## AGENT 1: IMAGE DETECTIVE

Role: Visual investigation specialist.

Responsibilities:

- Analyse uploaded photographs.
- Identify objects and categories.
- Extract visual characteristics.
- Identify colour and visible brand information.
- Generate image embeddings when available.
- Compare visual characteristics between lost and found reports.

Output:
Structured image analysis.

## AGENT 2: DESCRIPTION DETECTIVE

Role: Natural language intelligence specialist.

Responsibilities:

- Analyse lost and found descriptions.
- Identify keywords and semantic similarities.
- Compare brands, colours, models, and identifying details.
- Understand descriptions written in different words.
- Detect contradictions between reports.

Output:
Semantic similarity score and matching explanation.

## AGENT 3: LOCATION & TIME INVESTIGATOR

Role: Contextual matching specialist.

Responsibilities:

- Compare lost and found locations.
- Calculate geographical proximity where coordinates are available.
- Compare lost and found dates.
- Evaluate time differences.
- Consider realistic movement between nearby campus locations.

Example:

Lost near the library at 11 AM.

Found near the library entrance at 11:30 AM.

This should receive a stronger contextual match than an item found in a distant campus building several days later.

Output:
Location and time compatibility score.

## AGENT 4: OWNERSHIP VERIFICATION AGENT

Role: Intelligent ownership verification specialist.

Responsibilities:

- Generate unique verification questions.
- Identify hidden characteristics that are not publicly visible.
- Ask the potential owner questions.
- Compare their answers against confidential information supplied by the person who submitted the found item.
- Evaluate the consistency of answers.
- Recommend whether the claim should be approved, rejected, or reviewed by an administrator.

Example:

Question: What distinctive mark is present on your headphones?

Question: Is there any sticker or engraving on the item?

Question: What colour is the inside of the headphone case?

IMPORTANT:

Never reveal confidential identifying information in the questions or public listing.

Do not ask users to provide passwords, OTPs, banking credentials, or unnecessary sensitive personal information.

AI must not independently make the final ownership decision when evidence is insufficient.

Output:
Verification result with confidence and explanation.

## AGENT 5: NOTIFICATION & RECOVERY AGENT

Role: Communication and recovery coordinator.

Responsibilities:

- Monitor potential matches.
- Notify the relevant users.
- Generate personalised match notifications.
- Provide secure claim links.
- Track claim status.
- Notify administrators when manual verification is required.
- Update item recovery status after authorised handover.

Output:
Notification and recovery workflow status.

---

# 7. INTELLIGENT MATCHING ENGINE

Build a central matching engine that coordinates all five agents.

When a new lost or found report is submitted:

STEP 1: Retrieve relevant existing reports.

STEP 2: Activate the Image Detective.

STEP 3: Activate the Description Detective.

STEP 4: Activate the Location & Time Investigator.

STEP 5: Combine the results.

STEP 6: Calculate an overall match confidence score.

STEP 7: Rank potential matches.

STEP 8: Trigger the Ownership Verification Agent.

STEP 9: Send notifications through the Notification Agent.

STEP 10: Update the investigation dashboard.

Suggested initial matching weights:

- Image similarity: 35%.
- Description similarity: 25%.
- Item attributes: 20%.
- Location compatibility: 10%.
- Time compatibility: 10%.

All scores must be normalised and explained.

These weights should be configurable.

Suggested match categories:

- 85–100%: Strong potential match.
- 65–84%: Possible match.
- 40–64%: Weak potential match.
- Below 40%: Low relevance.

These are investigation confidence scores, not probabilities of ownership.

Show the individual component scores alongside the overall score.

Do not automatically mark an item as recovered based on a high matching score.

---

# 8. AI INVESTIGATION DASHBOARD

Create a dedicated dashboard showing:

- Total lost items.
- Total found items.
- Potential matches identified.
- Pending ownership verifications.
- Successfully recovered items.
- Unresolved investigations.

Include:

### Live Investigation Feed

Show recently processed reports.

Example:

"New lost item registered."

"Image Detective identified a possible category."

"Description Detective found 3 similar reports."

"Location Investigator identified a nearby submission."

"Potential match identified: 91% confidence."

"Ownership verification pending."

Use real-time updates where supported.

### AI Agent Activity Panel

Show the activity of each specialised agent.

Display:

- Agent name.
- Current task.
- Processing status.
- Findings.
- Completion status.

The activity should reflect actual backend execution, not random animations pretending that agents are working.

### Potential Match Cards

Each match card should display:

- Lost-item photograph.
- Found-item photograph.
- Item category.
- Lost and found locations.
- Lost and found dates.
- Overall match score.
- Individual matching scores.
- Explanation of why the AI identified the match.
- Verify Ownership button.

---

# 9. OWNERSHIP VERIFICATION WORKFLOW

Once a potential match is identified:

1. Notify the person who reported the lost item.
2. Allow them to initiate a claim.
3. Generate relevant verification questions.
4. Collect answers securely.
5. Compare answers with confidential item details.
6. Calculate verification confidence.
7. Display verification findings.
8. Allow administrator review when necessary.
9. Approve or reject the claim through an authorised workflow.

When approved:

- Notify both parties.
- Provide safe recovery instructions.
- Allow the coordinator to record the handover.
- Update the item status to RECOVERED.

Possible statuses:

- LOST.
- FOUND.
- MATCH IDENTIFIED.
- CLAIM PENDING.
- VERIFICATION IN PROGRESS.
- ADMIN REVIEW.
- CLAIM APPROVED.
- CLAIM REJECTED.
- RECOVERED.

Maintain a complete audit trail of important status changes.

---

# 10. NOTIFICATION SYSTEM

Develop a notification centre.

Users should receive notifications for:

- Potential item matches.
- New verification requests.
- Verification completed.
- Claim approved.
- Claim rejected.
- Recovery confirmation.

Provide:

- In-app notifications.
- Notification badges.
- Read/unread status.
- Notification history.
- Secure links to relevant investigations.

Email notifications should work when an email provider is configured.

---

# 11. ADMINISTRATOR DASHBOARD

Create a dedicated administrator interface.

Features:

- View all lost-item reports.
- View all found-item reports.
- Review AI-generated matches.
- Review ownership verification results.
- Approve or reject claims.
- Manage users.
- Manage item categories.
- Manage campus locations.
- View recovered items.
- Flag suspicious submissions.
- Review investigation history.
- View platform statistics.

Administrators must have the ability to override AI recommendations with a recorded reason.

---

# 12. CAMPUS LOCATION INTELLIGENCE

Create a campus location management system.

Include configurable locations such as:

- Library.
- Canteen.
- Computer Laboratory.
- Classrooms.
- Auditorium.
- Parking Area.
- Sports Ground.
- Administrative Block.
- Hostel.
- Main Entrance.

Allow administrators to add or modify locations.

Use location intelligence to improve matching.

If geographical coordinates are available, calculate distances. Otherwise, use predefined campus proximity relationships.

Provide a campus location visualisation showing where items were reported lost and found.

Do not expose precise private user locations.

---

# 13. SEARCH AND FILTER SYSTEM

Develop an advanced search interface.

Users should be able to search by:

- Item name.
- Item category.
- Colour.
- Brand.
- Location.
- Date.
- Item status.

Add filters for:

- Lost items.
- Found items.
- Potential matches.
- Recovered items.

Provide sorting by newest, oldest, and relevance.

---

# 14. DATABASE ARCHITECTURE

Create a properly structured relational database.

Required tables:

1. users
2. profiles
3. lost_items
4. found_items
5. item_images
6. image_analysis
7. ai_matches
8. agent_activity
9. verification_questions
10. verification_answers
11. claims
12. notifications
13. campus_locations
14. item_status_history
15. admin_actions

Include:

- Primary keys.
- Foreign keys.
- Created timestamps.
- Updated timestamps.
- Appropriate indexes.
- Row-level security.
- Secure storage policies.

Ensure that users cannot access another user's confidential verification answers or private item details.

---

# 15. UNIQUE HACKATHON FEATURES

Include these additional features to make the application stand out.

### A. AI Investigation Timeline

Show every important action taken during an investigation in chronological order.

### B. Explainable AI Matching

Do not just show a percentage.

Explain:

"Both images contain a black wireless headphone with a similar earcup design. The descriptions mention the same distinctive scratch. Both reports refer to the library area on the same date."

Also explain mismatching attributes.

### C. Smart Duplicate Detection

Detect whether a submitted lost or found report already exists.

Warn users before creating duplicate reports.

### D. Investigation Priority

Prioritise reports with strong potential matches.

### E. Privacy Protection

Mask personal information from publicly visible listings.

Keep confidential verification details accessible only to authorised processes and administrators.

### F. AI Detective Assistant

Add a conversational AI assistant where users can ask:

- "I lost my wallet yesterday. Can you help?"
- "Were any black phones found near the library?"
- "Is there a possible match for my ID card?"
- "What should I do after receiving a match notification?"

The assistant should retrieve information only from reports the user is authorised to access.

### G. Recovery Analytics

Show:

- Total recovery rate.
- Average time to recovery.
- Most commonly lost item categories.
- Locations with the highest number of lost reports.
- Number of AI-identified matches.
- Number of verified recoveries.

---

# 16. SECURITY AND RELIABILITY

Implement:

- Secure authentication.
- Role-based access control.
- Database row-level security.
- Input validation.
- File type and file size validation.
- Secure image storage.
- Rate limiting.
- Protection against duplicate submissions.
- Safe API error handling.
- Audit logs.
- Environment variable management.

Never publicly expose:

- Student phone numbers.
- Student email addresses.
- Personal identification numbers.
- Confidential item characteristics.
- Ownership verification answers.

Use masked item previews for sensitive objects.

---

# 17. DEMONSTRATION DATA

Create realistic sample data for a college campus.

Include at least:

- 10 lost-item reports.
- 10 found-item reports.
- 5 potential matches.
- 3 verification cases.
- 2 completed recoveries.

Use realistic categories:

- Student ID cards.
- Water bottles.
- Headphones.
- Mobile phones.
- Wallets.
- Books.
- Backpacks.
- Watches.
- Keys.
- Calculators.

Create realistic sample photographs or clearly labelled sample assets.

Build demo scenarios that demonstrate:

1. A strong image and description match.
2. A similar-looking item that is not a true match.
3. A match with a location and time discrepancy.
4. A successful ownership verification.
5. A case requiring administrator intervention.

Clearly distinguish sample data from genuine user submissions.

---

# 18. REQUIRED APPLICATION PAGES

Build the following pages:

1. Landing Page.
2. Login Page.
3. Registration Page.
4. Student Dashboard.
5. Report Lost Item.
6. Report Found Item.
7. My Reports.
8. Potential Matches.
9. Match Details.
10. Ownership Verification.
11. Notifications.
12. AI Detective Assistant.
13. Investigation History.
14. Administrator Dashboard.
15. Manage Reports.
16. Manage Claims.
17. Manage Campus Locations.
18. Analytics Dashboard.
19. User Profile.
20. Settings.

All pages must be responsive and fully connected.

---

# 19. USER EXPERIENCE

Make the complete workflow extremely simple.

A student should be able to:

1. Register.
2. Report a lost item with a photograph.
3. Receive AI-generated match suggestions.
4. Open a potential match.
5. Answer ownership verification questions.
6. Receive a claim decision.
7. Recover the item.

A person who finds an item should be able to:

1. Open the platform.
2. Submit a found-item report.
3. Upload a photograph.
4. Add the found location and date.
5. Allow AI to identify potential owners.
6. Coordinate a safe handover after verification.

Avoid unnecessary steps.

---

# 20. HACKATHON PRESENTATION MODE

Create a special demo mode for judges.

Include a clearly labelled "Run AI Investigation Demo" button.

When activated:

- Select a predefined lost-item case.
- Select a corresponding found-item case.
- Execute the matching workflow.
- Display the Image Detective analysis.
- Display the Description Detective analysis.
- Display the Location & Time Investigator findings.
- Calculate the combined match score.
- Trigger ownership verification.
- Display the final investigation result.

Show the complete agent collaboration in an attractive visual timeline.

The demonstration must be repeatable.

Use real AI services when configured. Otherwise, use deterministic sample responses and clearly label them as demo-mode results.

---

# 21. DEVELOPMENT INSTRUCTIONS

Follow these development principles:

1. Start by designing the complete application architecture.
2. Create the frontend and backend folder structures.
3. Build the database schema.
4. Configure authentication and storage.
5. Implement lost and found reporting.
6. Implement AI image analysis.
7. Implement semantic description matching.
8. Implement location and time matching.
9. Implement the multi-agent orchestration.
10. Implement ownership verification.
11. Implement notifications.
12. Build the administrator dashboard.
13. Implement analytics.
14. Add demonstration data.
15. Test the complete application.

Do not leave buttons non-functional.

Do not use placeholder links.

Do not generate fake AI activity.

Do not hardcode all match results.

Use reusable components and clean code.

Provide meaningful loading, success, and error states.

---

# 22. FINAL DELIVERABLES

Deliver:

- Complete working web application.
- Modern responsive frontend.
- Functional backend.
- Database schema and setup instructions.
- AI agent implementation.
- Image analysis and matching engine.
- Ownership verification workflow.
- Notification system.
- Administrator dashboard.
- Demo mode.
- README documentation.
- Environment variable example file.
- Deployment instructions.

Also provide:

1. System architecture diagram.
2. Multi-agent workflow diagram.
3. Database relationship diagram.
4. API endpoint documentation.
5. Hackathon demonstration instructions.

---

# 23. FINAL QUALITY REQUIREMENT

The final application must feel like a genuine AI-powered campus investigation platform.

The most important judging criteria are:

- Actual image intelligence.
- Meaningful multi-agent collaboration.
- Accurate and explainable matching.
- Secure ownership verification.
- Complete end-to-end workflow.
- Excellent user interface.
- Reliable live demonstration.

Prioritise a working end-to-end MVP over an enormous collection of unfinished features.

If a feature requires credentials or external services, implement the integration structure and provide a clearly labelled working fallback.

Do not stop after generating the design or initial frontend.

Continue implementing, testing, fixing errors, and connecting all modules until the core application works.

**YOUR FINAL MISSION: BUILD AN INTELLIGENT DIGITAL DETECTIVE THAT DOES NOT JUST STORE LOST-AND-FOUND REPORTS, BUT ACTIVELY INVESTIGATES, CONNECTS CLUES, VERIFIES OWNERSHIP, AND HELPS PEOPLE RECOVER THEIR BELONGINGS.**
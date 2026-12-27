-- ============================================================================
-- CommunityConnect — Seed Data
-- Dialect: PostgreSQL 15+
-- Load order: users -> nonprofits -> opportunities -> resources -> signups
-- NOTE: password_hash values are PLACEHOLDERS. Do not use in production.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- users (2)
-- ----------------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, role, first_name, last_name, phone, created_at) VALUES
('11111111-1111-1111-1111-111111111101', 'alex.rivera@example.com', '$2a$12$cuHPh26AWKe0JjIdGK1h5Oko5YmU6MCWQpK35TfMEffMWVCk7ik2u', 'volunteer', 'Alex', 'Rivera', '555-0101', '2026-01-10 09:00:00+00'),
('11111111-1111-1111-1111-111111111102', 'dana.chen@greenfuture.org', '$2a$12$cuHPh26AWKe0JjIdGK1h5Oko5YmU6MCWQpK35TfMEffMWVCk7ik2u', 'nonprofit_admin', 'Dana', 'Chen', '555-0102', '2026-01-10 09:00:00+00')
ON CONFLICT (email) DO NOTHING;

-- ----------------------------------------------------------------------------
-- nonprofits (3)
-- ----------------------------------------------------------------------------
INSERT INTO nonprofits (id, user_id, name, description, mission, address, city, state, zip_code, phone, email, website, logo_url, created_at) VALUES
('a5b9a846-af7d-40a0-be51-91cfc90f5642', '11111111-1111-1111-1111-111111111102', 'Green Future Environmental', 'Community-driven environmental stewardship and urban greening.', 'Protect and restore local ecosystems through volunteer-powered conservation.', '1200 SW Park Ave', 'Portland', 'OR', '97205', '555-0201', 'contact@greenfuture.org', 'https://greenfuture.example.org', 'https://assets.example.org/logos/greenfuture.png', '2026-02-01 08:00:00+00'),
('6720cc06-35bf-4d1c-a40e-7fbf2833f4c6', '11111111-1111-1111-1111-111111111102', 'City Harvest Food Bank', 'Fighting food insecurity by rescuing and distributing surplus food.', 'Ensure no neighbor goes hungry through food rescue and distribution.', '3400 E Cesar Chavez St', 'Austin', 'TX', '78702', '555-0202', 'info@cityharvest.example.org', 'https://cityharvest.example.org', 'https://assets.example.org/logos/cityharvest.png', '2026-02-01 08:00:00+00'),
('0ddb9c67-d88b-41f5-bf25-223f736a73a6', '11111111-1111-1111-1111-111111111102', 'Bright Horizons Tutoring', 'Free after-school and college-prep tutoring for underserved youth.', 'Close the opportunity gap through academic mentorship.', '770 Tremont St', 'Boston', 'MA', '02118', '555-0203', 'hello@brighthorizons.example.org', 'https://brighthorizons.example.org', 'https://assets.example.org/logos/brighthorizons.png', '2026-02-01 08:00:00+00')
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- opportunities (6)
-- ----------------------------------------------------------------------------
INSERT INTO opportunities (id, nonprofit_id, title, description, location, event_date, start_time, end_time, roles_needed, max_volunteers, is_active, created_at, updated_at) VALUES
('a88979d9-2bd9-4133-9b80-79c3eb1fa257', 'a5b9a846-af7d-40a0-be51-91cfc90f5642', 'Riverbank Cleanup', 'Remove litter and invasive plants along the Willamette riverbank.', 'Willamette River Greenway', '2027-04-10', '09:00:00', '12:00:00', ARRAY['general', 'landscaping']::TEXT[], 25, true, '2026-02-05 08:00:00+00', '2026-02-05 08:00:00+00'),
('e411679c-a62a-4647-a22d-003c0a491a82', 'a5b9a846-af7d-40a0-be51-91cfc90f5642', 'Neighborhood Tree Planting', 'Plant native trees in underserved neighborhoods.', 'Lents Park', '2027-05-08', '10:00:00', '13:00:00', ARRAY['planting', 'logistics']::TEXT[], 30, true, '2026-02-05 08:00:00+00', '2026-02-05 08:00:00+00'),
('1e0fb26a-6b75-4693-82ab-69dc76fa3676', '6720cc06-35bf-4d1c-a40e-7fbf2833f4c6', 'Food Sorting Drive', 'Sort and box donated food for distribution to local families.', 'City Harvest Warehouse', '2027-03-15', '09:00:00', '11:30:00', ARRAY['sorting', 'packing']::TEXT[], 20, true, '2026-02-05 08:00:00+00', '2026-02-05 08:00:00+00'),
('79a3d25b-ccb4-4819-8383-0986f07af2d7', '6720cc06-35bf-4d1c-a40e-7fbf2833f4c6', 'Community Meal Distribution', 'Serve prepared meals to guests at the community kitchen.', 'Central Kitchen', '2027-04-05', '11:00:00', '14:00:00', ARRAY['serving', 'hospitality']::TEXT[], 40, true, '2026-02-05 08:00:00+00', '2026-02-05 08:00:00+00'),
('78689958-ee7e-43e1-819f-2d3f98adece5', '0ddb9c67-d88b-41f5-bf25-223f736a73a6', 'After-School Tutoring', 'Tutor K-8 students in math and reading.', 'Bright Horizons Center', '2027-03-20', '15:30:00', '17:30:00', ARRAY['tutor', 'mentor']::TEXT[], 15, true, '2026-02-05 08:00:00+00', '2026-02-05 08:00:00+00'),
('e10faa7a-d9a5-4b35-b5d7-a9cb1b2a7546', '0ddb9c67-d88b-41f5-bf25-223f736a73a6', 'College Prep Workshop', 'Help high schoolers with college essays and applications.', 'Boston Public Library - Copley', '2027-04-22', '10:00:00', '13:00:00', ARRAY['mentor', 'essay_reviewer']::TEXT[], 25, true, '2026-02-05 08:00:00+00', '2026-02-05 08:00:00+00')
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- resources (4)
-- ----------------------------------------------------------------------------
INSERT INTO resources (id, name, description, category, address, city, state, zip_code, phone, contact_person, is_active, created_at) VALUES
('c7e02dda-d9b4-49f8-8cdc-589e4d140246', 'Community Kitchen', 'Free meals and food pantry services for Austin residents.', 'Food & Nutrition', '3400 E Cesar Chavez St', 'Austin', 'TX', '78702', '555-0301', 'Maria Lopez', true, '2026-02-01 08:00:00+00'),
('75c9aeea-3eab-408a-9aa9-6e403be2710e', 'East Branch Public Library', 'Public library with study spaces and free internet.', 'Education', '770 Tremont St', 'Boston', 'MA', '02118', '555-0302', 'James Okoye', true, '2026-02-01 08:00:00+00'),
('f9e41187-9f89-4149-9911-870cb40e53a1', 'Lents Community Recreation Center', 'Recreation center offering youth programs and fitness.', 'Recreation', '5600 SE 104th Ave', 'Portland', 'OR', '97266', '555-0303', 'Sam Nguyen', true, '2026-02-01 08:00:00+00'),
('0f5ceaea-40e9-4659-858a-0822541a51ea', 'Neighborhood Food Pantry', 'Emergency food pantry and nutrition assistance.', 'Food & Nutrition', '1100 E 7th St', 'Austin', 'TX', '78702', '555-0304', 'Rosa Mendez', true, '2026-02-01 08:00:00+00')
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- End of seed.sql
-- ============================================================================

-- ============================================================================
-- CommunityConnect — PostgreSQL Schema
-- Dialect: PostgreSQL 15+
-- Extension: pgcrypto (gen_random_uuid())
-- ============================================================================

-- Enable the pgcrypto extension so gen_random_uuid() is available.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- users
-- Platform accounts (volunteers and nonprofit admins).
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    phone         VARCHAR(30),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_role CHECK (role IN ('volunteer', 'nonprofit_admin'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ----------------------------------------------------------------------------
-- nonprofits
-- Organizations that post volunteer opportunities.
-- ----------------------------------------------------------------------------
CREATE TABLE nonprofits (
    id          UUID         NOT NULL DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL,
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    mission     TEXT,
    address     VARCHAR(255),
    city        VARCHAR(100),
    state       VARCHAR(50),
    zip_code    VARCHAR(20),
    phone       VARCHAR(30),
    email       VARCHAR(255),
    website     VARCHAR(255),
    logo_url    VARCHAR(500),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    CONSTRAINT nonprofits_user_id_fk
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_nonprofits_user_id ON nonprofits(user_id);
CREATE INDEX idx_nonprofits_city_state ON nonprofits(city, state);

-- ----------------------------------------------------------------------------
-- opportunities
-- Volunteer opportunities posted by nonprofits.
-- ----------------------------------------------------------------------------
CREATE TABLE opportunities (
    id             UUID         NOT NULL DEFAULT gen_random_uuid(),
    nonprofit_id   UUID         NOT NULL,
    title          VARCHAR(255) NOT NULL,
    description    TEXT         NOT NULL,
    location       VARCHAR(255),
    event_date     DATE         NOT NULL,
    start_time     TIME         NOT NULL,
    end_time       TIME         NOT NULL,
    roles_needed   TEXT[]       NOT NULL DEFAULT '{}',
    max_volunteers INTEGER      NOT NULL DEFAULT 1,
    is_active      BOOLEAN      NOT NULL DEFAULT true,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    CONSTRAINT opportunities_nonprofit_id_fk
        FOREIGN KEY (nonprofit_id) REFERENCES nonprofits(id) ON DELETE CASCADE,
    CONSTRAINT chk_opportunities_end_time_after_start
        CHECK (end_time > start_time),
    CONSTRAINT chk_opportunities_max_volunteers
        CHECK (max_volunteers >= 1)
);

CREATE INDEX idx_opportunities_nonprofit_id ON opportunities(nonprofit_id);
CREATE INDEX idx_opportunities_event_date ON opportunities(event_date);
CREATE INDEX idx_opportunities_is_active ON opportunities(is_active);

-- Keep opportunities.updated_at fresh on every UPDATE.
CREATE OR REPLACE FUNCTION refresh_opportunities_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_opportunities_updated_at
BEFORE UPDATE ON opportunities
FOR EACH ROW
EXECUTE FUNCTION refresh_opportunities_updated_at();

-- ----------------------------------------------------------------------------
-- signups
-- Volunteer signups for opportunities.
-- ----------------------------------------------------------------------------
CREATE TABLE signups (
    id            UUID      NOT NULL DEFAULT gen_random_uuid(),
    opportunity_id UUID     NOT NULL,
    volunteer_id  UUID      NOT NULL,
    status        VARCHAR(20) NOT NULL DEFAULT 'pending',
    signed_up_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    CONSTRAINT signups_opportunity_id_fk
        FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE,
    CONSTRAINT signups_volunteer_id_fk
        FOREIGN KEY (volunteer_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_signups_status
        CHECK (status IN ('pending', 'confirmed', 'cancelled')),
    CONSTRAINT uq_signups_one_per_volunteer_per_opportunity
        UNIQUE (opportunity_id, volunteer_id)
);

CREATE INDEX idx_signups_opportunity_id ON signups(opportunity_id);
CREATE INDEX idx_signups_volunteer_id ON signups(volunteer_id);
CREATE INDEX idx_signups_status ON signups(status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_signups_one_per_volunteer_per_opportunity
    ON signups(opportunity_id, volunteer_id);

-- ----------------------------------------------------------------------------
-- resources
-- Community resources (food banks, libraries, centers, etc.).
-- ----------------------------------------------------------------------------
CREATE TABLE resources (
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    name          VARCHAR(255) NOT NULL,
    description   TEXT,
    category      VARCHAR(100),
    address       VARCHAR(255),
    city          VARCHAR(100),
    state         VARCHAR(50),
    zip_code      VARCHAR(20),
    phone         VARCHAR(30),
    contact_person VARCHAR(200),
    is_active     BOOLEAN      NOT NULL DEFAULT true,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (id)
);

CREATE INDEX idx_resources_category ON resources(category);
CREATE INDEX idx_resources_is_active ON resources(is_active);

-- ============================================================================
-- End of schema.sql
-- ============================================================================

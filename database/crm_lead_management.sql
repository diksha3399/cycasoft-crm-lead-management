-- ============================================================
-- CRM LEAD MANAGEMENT MODULE
-- Technology: MySQL
-- ============================================================
-- NOTE:
-- 1. Run this script inside the existing CycaSoft ERP database.
-- 2. Existing users/employees table is intentionally NOT created here.
-- 3. assigned_to, created_by and converted_by are kept as INT so
--    they can be mapped to the existing ERP users/employees table.
-- 4. If your existing user ID is BIGINT/UNSIGNED, change these
--    columns accordingly before adding foreign keys.
--
-- Example:
-- USE your_existing_erp_database;
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- 1. LEAD SOURCES
-- ============================================================

CREATE TABLE IF NOT EXISTS crm_lead_sources (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    status TINYINT(1) NOT NULL DEFAULT 1,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uk_crm_lead_source_name (name),
    INDEX idx_crm_lead_source_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 2. LEAD STATUSES
-- ============================================================

CREATE TABLE IF NOT EXISTS crm_lead_statuses (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    sequence_no INT NOT NULL DEFAULT 0,
    status TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uk_crm_lead_status_name (name),
    INDEX idx_crm_lead_status_active (status),
    INDEX idx_crm_lead_status_sequence (sequence_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 3. LEAD PRIORITIES
-- ============================================================

CREATE TABLE IF NOT EXISTS crm_lead_priorities (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    sequence_no INT NOT NULL DEFAULT 0,
    status TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uk_crm_lead_priority_name (name),
    INDEX idx_crm_lead_priority_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 4. LEAD LOST REASONS
-- ============================================================

CREATE TABLE IF NOT EXISTS crm_lead_lost_reasons (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(150) NOT NULL,
    status TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uk_crm_lost_reason_name (name),
    INDEX idx_crm_lost_reason_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 5. MAIN CRM LEADS TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS crm_leads (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    lead_no VARCHAR(30) NOT NULL,

    lead_name VARCHAR(150) NOT NULL,
    company_name VARCHAR(150) NULL,

    mobile VARCHAR(20) NOT NULL,
    alternate_mobile VARCHAR(20) NULL,
    email VARCHAR(150) NULL,
    website VARCHAR(255) NULL,

    industry VARCHAR(100) NULL,
    designation VARCHAR(100) NULL,

    source_id INT UNSIGNED NULL,
    status_id INT UNSIGNED NOT NULL,
    priority_id INT UNSIGNED NOT NULL,

    assigned_to INT UNSIGNED NULL,

    expected_value DECIMAL(15,2) NULL DEFAULT 0.00,
    product_service VARCHAR(255) NULL,
    quantity DECIMAL(12,2) NULL,
    expected_closing_date DATE NULL,

    address TEXT NULL,
    city VARCHAR(100) NULL,
    state VARCHAR(100) NULL,
    country VARCHAR(100) NULL,
    pincode VARCHAR(20) NULL,

    remarks TEXT NULL,

    converted_date DATETIME NULL,
    converted_by INT UNSIGNED NULL,

    lost_reason_id INT UNSIGNED NULL,
    lost_reason_text VARCHAR(255) NULL,

    is_deleted TINYINT(1) NOT NULL DEFAULT 0,

    created_by INT UNSIGNED NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    UNIQUE KEY uk_crm_lead_no (lead_no),

    INDEX idx_crm_lead_name (lead_name),
    INDEX idx_crm_lead_company (company_name),
    INDEX idx_crm_lead_mobile (mobile),
    INDEX idx_crm_lead_email (email),
    INDEX idx_crm_lead_source (source_id),
    INDEX idx_crm_lead_status (status_id),
    INDEX idx_crm_lead_priority (priority_id),
    INDEX idx_crm_lead_assigned (assigned_to),
    INDEX idx_crm_lead_created_by (created_by),
    INDEX idx_crm_lead_created_at (created_at),
    INDEX idx_crm_lead_closing_date (expected_closing_date),
    INDEX idx_crm_lead_deleted (is_deleted),

    CONSTRAINT fk_crm_lead_source
        FOREIGN KEY (source_id)
        REFERENCES crm_lead_sources(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT fk_crm_lead_status
        FOREIGN KEY (status_id)
        REFERENCES crm_lead_statuses(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_crm_lead_priority
        FOREIGN KEY (priority_id)
        REFERENCES crm_lead_priorities(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_crm_lead_lost_reason
        FOREIGN KEY (lost_reason_id)
        REFERENCES crm_lead_lost_reasons(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 6. LEAD FOLLOW-UPS
-- ============================================================

CREATE TABLE IF NOT EXISTS crm_lead_followups (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    lead_id INT UNSIGNED NOT NULL,

    followup_date DATE NOT NULL,
    followup_time TIME NULL,

    followup_type ENUM(
        'Call',
        'Email',
        'Meeting',
        'WhatsApp',
        'Demo',
        'Site Visit',
        'Other'
    ) NOT NULL DEFAULT 'Call',

    remarks TEXT NULL,

    next_followup_date DATE NULL,
    next_followup_time TIME NULL,

    created_by INT UNSIGNED NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    INDEX idx_crm_followup_lead (lead_id),
    INDEX idx_crm_followup_date (followup_date),
    INDEX idx_crm_next_followup_date (next_followup_date),
    INDEX idx_crm_followup_created_by (created_by),

    CONSTRAINT fk_crm_followup_lead
        FOREIGN KEY (lead_id)
        REFERENCES crm_leads(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 7. LEAD ACTIVITY HISTORY
-- ============================================================

CREATE TABLE IF NOT EXISTS crm_lead_activities (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,

    lead_id INT UNSIGNED NOT NULL,

    activity_type ENUM(
        'Lead Created',
        'Lead Updated',
        'Lead Assigned',
        'Status Changed',
        'Priority Changed',
        'Follow-up Added',
        'Follow-up Updated',
        'Follow-up Deleted',
        'Lead Converted',
        'Lead Lost',
        'Lead Restored'
    ) NOT NULL,

    old_value TEXT NULL,
    new_value TEXT NULL,

    description TEXT NULL,

    created_by INT UNSIGNED NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    INDEX idx_crm_activity_lead (lead_id),
    INDEX idx_crm_activity_type (activity_type),
    INDEX idx_crm_activity_created_by (created_by),
    INDEX idx_crm_activity_created_at (created_at),

    CONSTRAINT fk_crm_activity_lead
        FOREIGN KEY (lead_id)
        REFERENCES crm_leads(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 8. MASTER DATA
-- ============================================================

INSERT INTO crm_lead_sources (name)
SELECT 'Website'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Website'
);

INSERT INTO crm_lead_sources (name)
SELECT 'Google'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Google'
);

INSERT INTO crm_lead_sources (name)
SELECT 'Facebook'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Facebook'
);

INSERT INTO crm_lead_sources (name)
SELECT 'Instagram'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Instagram'
);

INSERT INTO crm_lead_sources (name)
SELECT 'LinkedIn'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'LinkedIn'
);

INSERT INTO crm_lead_sources (name)
SELECT 'Referral'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Referral'
);

INSERT INTO crm_lead_sources (name)
SELECT 'Cold Call'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Cold Call'
);

INSERT INTO crm_lead_sources (name)
SELECT 'Email'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Email'
);

INSERT INTO crm_lead_sources (name)
SELECT 'Exhibition'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Exhibition'
);

INSERT INTO crm_lead_sources (name)
SELECT 'Other'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_sources WHERE name = 'Other'
);


INSERT INTO crm_lead_statuses (name, sequence_no)
SELECT 'New', 1
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_statuses WHERE name = 'New'
);

INSERT INTO crm_lead_statuses (name, sequence_no)
SELECT 'Contacted', 2
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_statuses WHERE name = 'Contacted'
);

INSERT INTO crm_lead_statuses (name, sequence_no)
SELECT 'Qualified', 3
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_statuses WHERE name = 'Qualified'
);

INSERT INTO crm_lead_statuses (name, sequence_no)
SELECT 'Proposal Sent', 4
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_statuses WHERE name = 'Proposal Sent'
);

INSERT INTO crm_lead_statuses (name, sequence_no)
SELECT 'Negotiation', 5
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_statuses WHERE name = 'Negotiation'
);

INSERT INTO crm_lead_statuses (name, sequence_no)
SELECT 'Converted', 6
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_statuses WHERE name = 'Converted'
);

INSERT INTO crm_lead_statuses (name, sequence_no)
SELECT 'Lost', 7
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_statuses WHERE name = 'Lost'
);


INSERT INTO crm_lead_priorities (name, sequence_no)
SELECT 'Low', 1
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_priorities WHERE name = 'Low'
);

INSERT INTO crm_lead_priorities (name, sequence_no)
SELECT 'Medium', 2
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_priorities WHERE name = 'Medium'
);

INSERT INTO crm_lead_priorities (name, sequence_no)
SELECT 'High', 3
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_priorities WHERE name = 'High'
);

INSERT INTO crm_lead_priorities (name, sequence_no)
SELECT 'Urgent', 4
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_priorities WHERE name = 'Urgent'
);


INSERT INTO crm_lead_lost_reasons (name)
SELECT 'Price Too High'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_lost_reasons WHERE name = 'Price Too High'
);

INSERT INTO crm_lead_lost_reasons (name)
SELECT 'Competitor Selected'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_lost_reasons WHERE name = 'Competitor Selected'
);

INSERT INTO crm_lead_lost_reasons (name)
SELECT 'No Requirement'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_lost_reasons WHERE name = 'No Requirement'
);

INSERT INTO crm_lead_lost_reasons (name)
SELECT 'Not Interested'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_lost_reasons WHERE name = 'Not Interested'
);

INSERT INTO crm_lead_lost_reasons (name)
SELECT 'Budget Issue'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_lost_reasons WHERE name = 'Budget Issue'
);

INSERT INTO crm_lead_lost_reasons (name)
SELECT 'Duplicate Lead'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_lost_reasons WHERE name = 'Duplicate Lead'
);

INSERT INTO crm_lead_lost_reasons (name)
SELECT 'Other'
WHERE NOT EXISTS (
    SELECT 1 FROM crm_lead_lost_reasons WHERE name = 'Other'
);


-- ============================================================
-- 9. OPTIONAL TEST LEADS
-- ============================================================
-- Uncomment this section if sample records are required.
--
-- INSERT INTO crm_leads (
--     lead_no,
--     lead_name,
--     company_name,
--     mobile,
--     email,
--     source_id,
--     status_id,
--     priority_id,
--     expected_value,
--     remarks
-- )
-- SELECT
--     'LD-2026-0001',
--     'ABC Industries',
--     'ABC Pvt Ltd',
--     '9876543210',
--     'abc@example.com',
--     s.id,
--     st.id,
--     p.id,
--     500000.00,
--     'Interested in product demo'
-- FROM crm_lead_sources s
-- JOIN crm_lead_statuses st
--     ON st.name = 'New'
-- JOIN crm_lead_priorities p
--     ON p.name = 'High'
-- WHERE s.name = 'Website'
--   AND NOT EXISTS (
--       SELECT 1
--       FROM crm_leads
--       WHERE lead_no = 'LD-2026-0001'
--   );


SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- END OF CRM LEAD MANAGEMENT SCRIPT
-- ============================================================

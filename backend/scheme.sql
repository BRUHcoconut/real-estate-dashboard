
CREATE TABLE PERSON (
    person_id INT PRIMARY KEY,
    name NVARCHAR(255) NOT NULL
);
CREATE TABLE EMAIL (
    email_id INT PRIMARY KEY,
    person_id INT FOREIGN KEY REFERENCES PERSON(person_id),
    email_address VARCHAR(255) UNIQUE,
    email_type VARCHAR(20)
);
CREATE TABLE PHONE_NUM (
    phone_id INT PRIMARY KEY,
    person_id INT FOREIGN KEY REFERENCES PERSON(person_id),
    country_code VARCHAR(10) DEFAULT '+84',
    phone_type VARCHAR(20),
    phone_number VARCHAR(10) NOT NULL UNIQUE
);
CREATE TABLE OWNER (
    person_id INT PRIMARY KEY FOREIGN KEY REFERENCES PERSON(person_id)
);
CREATE TABLE AGENT (
    person_id INT PRIMARY KEY FOREIGN KEY REFERENCES PERSON(person_id),
    years_experience INT DEFAULT 0,
    rating FLOAT NULL
);
CREATE TABLE CUSTOMER (
    person_id INT PRIMARY KEY FOREIGN KEY REFERENCES PERSON(person_id),
    max_budget DECIMAL(15,2) NULL
);
CREATE TABLE ACCOUNT (
    account_id      INT PRIMARY KEY IDENTITY(1,1),
    person_id       INT NOT NULL UNIQUE FOREIGN KEY REFERENCES PERSON(person_id),
    username        VARCHAR(50) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    account_role    VARCHAR(10) NOT NULL CHECK (account_role IN ('owner', 'agent', 'customer')),
    is_active       BIT NOT NULL DEFAULT 1,
    created_at      DATETIME NOT NULL DEFAULT GETDATE(),
    last_login      DATETIME NULL
);
CREATE TABLE ADDRESS (
    address_id INT PRIMARY KEY IDENTITY(1,1),
    street_address NVARCHAR(255),
    ward_district NVARCHAR(100),
    city_province NVARCHAR(100)
);
CREATE TABLE PROPERTY (
    property_id INT PRIMARY KEY IDENTITY(1,1),
    address_id  INT FOREIGN KEY REFERENCES ADDRESS(address_id),
    type        NVARCHAR(50),
    status      NVARCHAR(50),
    area        FLOAT,
    price       DECIMAL(15,2),
    description NVARCHAR(MAX),
    image_url   NVARCHAR(MAX)
);
CREATE TABLE PROP_OWN (
    property_id INT FOREIGN KEY REFERENCES PROPERTY(property_id),
    person_id   INT FOREIGN KEY REFERENCES PERSON(person_id),
    start_date  DATE NOT NULL,
    end_date    DATE NULL,
    PRIMARY KEY (property_id, person_id, start_date)
);
CREATE TABLE CONTRACT (
    contract_id   INT PRIMARY KEY IDENTITY(1,1),
    property_id   INT FOREIGN KEY REFERENCES PROPERTY(property_id),
    customer_id   INT FOREIGN KEY REFERENCES CUSTOMER(person_id),
    agent_id      INT FOREIGN KEY REFERENCES AGENT(person_id),
    contract_type NVARCHAR(50),
    start_date    DATE,
    end_date      DATE NULL,
    price         DECIMAL(15,2)
);
CREATE TABLE PAYMENT (
    payment_id   INT PRIMARY KEY IDENTITY(1,1),
    contract_id  INT FOREIGN KEY REFERENCES CONTRACT(contract_id),
    amount       DECIMAL(15,2),
    payment_date DATETIME DEFAULT GETDATE(),
    payment_method NVARCHAR(50)
);
CREATE TABLE VIEWING (
    viewing_id     INT PRIMARY KEY IDENTITY(1,1),
    property_id    INT FOREIGN KEY REFERENCES PROPERTY(property_id),
    customer_id    INT FOREIGN KEY REFERENCES CUSTOMER(person_id),
    agent_id       INT FOREIGN KEY REFERENCES AGENT(person_id),
    view_date      DATETIME,
    viewing_status NVARCHAR(50),
    feedback       NVARCHAR(MAX)
);
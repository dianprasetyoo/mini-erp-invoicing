#!/bin/sh
# Runs once, when the PostgreSQL data volume is first created.
# Creates one schema per microservice, owned by that service's own login role,
# so a service can never read or write another service's tables.
# CREATEDB lets each role create the shadow database used by `prisma migrate dev`.
set -eu

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<EOSQL
CREATE ROLE auth_service LOGIN CREATEDB PASSWORD '${AUTH_DB_PASSWORD}';
CREATE ROLE customers_service LOGIN CREATEDB PASSWORD '${CUSTOMERS_DB_PASSWORD}';
CREATE ROLE invoices_service LOGIN CREATEDB PASSWORD '${INVOICES_DB_PASSWORD}';

CREATE SCHEMA auth AUTHORIZATION auth_service;
CREATE SCHEMA customers AUTHORIZATION customers_service;
CREATE SCHEMA invoices AUTHORIZATION invoices_service;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
EOSQL

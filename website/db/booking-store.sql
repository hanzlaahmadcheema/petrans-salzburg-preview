-- Compatibility entry point for local psql users.
-- Production and QA changes must use the checksum-tracked migration runner.
\ir migrations/202612140001_booking_store.sql

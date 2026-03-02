# DeskPulse Database Schema

## Users

users
------
id (PK)  
employee_id (unique)  
first_name  
last_name  
email (unique)  
password_hash  
department  
manager_id (FK users.id)  
role ENUM (EMPLOYEE, SUPPORT_AGENT, TEAM_LEAD, IT_ADMIN)  
is_active  
created_at  
updated_at  

## SLA Policies

sla_policies
------------
priority (PK) ENUM (P1, P2, P3, P4)  
response_hours  
resolution_hours  
updated_at  

## Tickets

tickets
-------
id (PK)  
ticket_number (unique)  
requester_id (FK users.id)  
category ENUM (HARDWARE, SOFTWARE, NETWORK, ACCESS)  
priority ENUM (P1, P2, P3, P4)  
status ENUM (OPEN, ASSIGNED, IN_PROGRESS, AWAITING_USER, RESOLVED, CLOSED)  
assigned_agent_id (FK users.id, nullable)  
manager_id (FK users.id, nullable)  
routing_department (nullable)  
routing_reason (nullable)  
subject  
description  
due_response_at  
due_resolution_at  
first_response_at (nullable)  
resolved_at (nullable)  
closed_at (nullable)  
created_at  
updated_at  

## Ticket Messages

ticket_messages
---------------
id (PK)  
ticket_id (FK tickets.id)  
sender_id (FK users.id)  
message_body  
is_internal_note  
created_at  

## Ticket Assignments

ticket_assignments
------------------
id (PK)  
ticket_id (FK tickets.id)  
assigned_to (FK users.id)  
assigned_by (FK users.id)  
assigned_at  
unassigned_at (nullable)  

## On-Call Shifts

on_call_shifts
--------------
id (PK)  
agent_id (FK users.id)  
team_lead_id (FK users.id, nullable)  
starts_at  
ends_at  
created_at  

## Assets

assets
------
id (PK)  
asset_tag (unique)  
type ENUM (LAPTOP, MONITOR, PERIPHERAL)  
brand  
model  
serial_number  
status ENUM (AVAILABLE, ASSIGNED, RETIRED)  
created_at  

## Asset Assignments

asset_assignments
-----------------
id (PK)  
asset_id (FK assets.id)  
assigned_to (FK users.id)  
assigned_at  
returned_at (nullable)  

## Knowledge Base

kb_articles
-----------
id (PK)  
title  
content  
category ENUM (HARDWARE, SOFTWARE, NETWORK, ACCESS)  
search_keywords (nullable)  
search_vector (nullable)  
is_published  
created_by (FK users.id)  
created_at  
updated_at  

## Ticket Satisfaction

ticket_satisfaction
-------------------
ticket_id (PK, FK tickets.id)  
rating (1–5)  
comment (nullable)  
submitted_by (FK users.id)  
submitted_at  

## Holidays

holidays
--------
id (PK)  
date (unique)  
name  
created_at  

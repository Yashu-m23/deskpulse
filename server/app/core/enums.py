from enum import Enum


class Role(str, Enum):
    EMPLOYEE = "EMPLOYEE"
    SUPPORT_AGENT = "SUPPORT_AGENT"
    TEAM_LEAD = "TEAM_LEAD"
    IT_ADMIN = "IT_ADMIN"


class Priority(str, Enum):
    P1 = "P1"
    P2 = "P2"
    P3 = "P3"
    P4 = "P4"


class Category(str, Enum):
    HARDWARE = "HARDWARE"
    SOFTWARE = "SOFTWARE"
    NETWORK = "NETWORK"
    ACCESS = "ACCESS"


class TicketStatus(str, Enum):
    OPEN = "OPEN"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    AWAITING_USER = "AWAITING_USER"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"


class AssetType(str, Enum):
    LAPTOP = "LAPTOP"
    MONITOR = "MONITOR"
    PERIPHERAL = "PERIPHERAL"


class AssetStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    ASSIGNED = "ASSIGNED"
    RETIRED = "RETIRED"


class SlaBreachType(str, Enum):
    RESPONSE = "response"
    RESOLUTION = "resolution"


class SlaBreachNotificationStatus(str, Enum):
    PENDING = "PENDING"
    SENT = "SENT"


from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    ForeignKey
)

from sqlalchemy.sql import func
from database import Base


class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(Integer, primary_key=True)
    name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(20))
    location = Column(String(200))


class BloodBank(Base):
    __tablename__ = "blood_banks"

    id = Column(Integer, primary_key=True)
    name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(20))
    location = Column(String(200))
    latitude = Column(Float)
    longitude = Column(Float)


class BloodInventory(Base):
    __tablename__ = "blood_inventory"

    id = Column(Integer, primary_key=True)

    bank_id = Column(
        Integer,
        ForeignKey("blood_banks.id"),
        nullable=False
    )

    blood_group = Column(String(5), nullable=False)
    component = Column(String(100), nullable=False)
    available_units = Column(Integer, default=0)
    reserved_units = Column(Integer, default=0)


class EmergencyRequest(Base):
    __tablename__ = "emergency_requests"

    id = Column(String(100), primary_key=True)

    hospital_id = Column(
        Integer,
        ForeignKey("hospitals.id"),
        nullable=False
    )

    blood_group = Column(String(5), nullable=False)
    component = Column(String(100), nullable=False)
    required_units = Column(Integer, nullable=False)
    urgency = Column(String(20), nullable=False)
    location = Column(String(200))
    status = Column(String(50), default="Pending")

    created_at = Column(
        DateTime,
        server_default=func.now()
    )


class Allocation(Base):
    __tablename__ = "allocations"

    id = Column(Integer, primary_key=True)

    request_id = Column(
        String(100),
        ForeignKey("emergency_requests.id"),
        nullable=False
    )

    inventory_id = Column(
        Integer,
        ForeignKey("blood_inventory.id"),
        nullable=False
    )

    allocated_units = Column(Integer, nullable=False)
    status = Column(String(30), default="Pending")

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

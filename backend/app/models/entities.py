from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, ForeignKey, JSON
from sqlalchemy.sql import func
from ..db import Base

class MonitoringZone(Base):
    __tablename__ = "monitoring_zones"
    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    radius_km = Column(Float, default=2.0)
    country = Column(String, default="")
    region = Column(String, default="")
    frequency_days = Column(Integer, default=7)
    alert_threshold_pct = Column(Float, default=15.0)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Observation(Base):
    __tablename__ = "observations"
    id = Column(Integer, primary_key=True)
    zone_id = Column(Integer, ForeignKey("monitoring_zones.id"), nullable=True)
    source = Column(String, default="Sentinel-2 L2A (Copernicus/ESA)")
    collection = Column(String, default="sentinel-2-l2a")
    item_id = Column(String, nullable=False)
    capture_date = Column(String, nullable=False)
    cloud_cover = Column(Float, default=0.0)
    resolution_m = Column(Integer, default=10)
    bbox = Column(JSON, default=list)
    center_lat = Column(Float)
    center_lon = Column(Float)
    assets = Column(JSON, default=dict)      # asset hrefs (visual, B04, B08, B11, SCL etc)
    thumbnail = Column(String)
    tile_url = Column(String)                  # real preview/xyz tile or preview image
    status = Column(String, default="actual")  # actual|historical|simulated|awaiting
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Detection(Base):
    __tablename__ = "detections"
    id = Column(Integer, primary_key=True)
    observation_id = Column(Integer, ForeignKey("observations.id"))
    zone_id = Column(Integer, ForeignKey("monitoring_zones.id"), nullable=True)
    label = Column(String, default="Potential Dumping Site")  # never "confirmed"
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    area_ha = Column(Float, default=0.0)
    confidence = Column(Float, default=0.0)    # 0-1
    risk = Column(String, default="Medium")    # Low/Medium/High/Critical
    model_version = Column(String, default="ecoeye-baseline-v1-spectral")
    signals = Column(JSON, default=dict)       # ndvi, bsi, brightness, etc.
    explanation = Column(Text, default="")
    status = Column(String, default="requires_verification") # requires_verification|investigating|verified|dismissed
    first_seen = Column(String)
    last_seen = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ChangeEvent(Base):
    __tablename__ = "change_events"
    id = Column(Integer, primary_key=True)
    zone_id = Column(Integer, ForeignKey("monitoring_zones.id"), nullable=True)
    detection_id = Column(Integer, ForeignKey("detections.id"), nullable=True)
    before_obs_id = Column(Integer, ForeignKey("observations.id"))
    after_obs_id = Column(Integer, ForeignKey("observations.id"))
    location_name = Column(String, default="")
    lat = Column(Float)
    lon = Column(Float)
    prev_area_ha = Column(Float, default=0.0)
    curr_area_ha = Column(Float, default=0.0)
    change_pct = Column(Float, default=0.0)
    confidence = Column(Float, default=0.0)
    summary = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True)
    zone_id = Column(Integer, ForeignKey("monitoring_zones.id"), nullable=True)
    detection_id = Column(Integer, ForeignKey("detections.id"), nullable=True)
    severity = Column(String, default="Medium")
    title = Column(String, nullable=False)
    location = Column(String, default="")
    lat = Column(Float)
    lon = Column(Float)
    reason = Column(Text, default="")
    area_ha = Column(Float, default=0.0)
    change_pct = Column(Float, nullable=True)
    confidence = Column(Float, default=0.0)
    recommended_action = Column(Text, default="Field verification recommended.")
    evidence = Column(JSON, default=dict)   # image urls, obs ids
    read = Column(Boolean, default=False)
    investigated = Column(Boolean, default=False)
    dedupe_key = Column(String, default="", index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class CommunityReport(Base):
    __tablename__ = "community_reports"
    id = Column(Integer, primary_key=True)
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    description = Column(Text, default="")
    photo_url = Column(String, default="")
    reporter = Column(String, default="anonymous")
    status = Column(String, default="submitted") # submitted|reviewing|verified|dismissed
    admin_note = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class SettingKV(Base):
    __tablename__ = "settings"
    key = Column(String, primary_key=True)
    value = Column(JSON, default=dict)

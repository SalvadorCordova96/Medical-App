from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

class CustomField(BaseModel):
    id: str
    name: str
    type: str  # 'text', 'number', 'date', 'select'
    required: bool = False
    options: Optional[List[str]] = None

class CustomTagBase(BaseModel):
    name: str
    color: str
    fields: List[CustomField]

class CustomTagCreate(CustomTagBase):
    pass

class CustomTag(CustomTagBase):
    id: str
    table_name: str
    created_at: Optional[str] = None

class CustomEventBase(BaseModel):
    fecha: str
    hora: str
    duracion: int
    data: Dict[str, Any]

class CustomEventCreate(CustomEventBase):
    pass

class CustomEvent(CustomEventBase):
    id: int
    tag_id: str
    created_at: Optional[str] = None

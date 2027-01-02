from fastapi import APIRouter
from fastapi.responses import FileResponse

router = APIRouter()

@router.get("/stats")
@router.get("/tools")
@router.get("/duplicates")
@router.get("/junk")
@router.get("/analyze")
@router.get("/audit")
@router.get("/import")
@router.get("/programs")
@router.get("/config")
@router.get("/notifications")
@router.get("/github")
@router.get("/map")
@router.get("/world-db")
@router.get("/pools-editor")
@router.get("/timeline")
@router.get("/waypoints")
def clean_tool_pages():
    return FileResponse("search.html")

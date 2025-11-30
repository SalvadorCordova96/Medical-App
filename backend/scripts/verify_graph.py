import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import sys
import traceback

try:
    from cognita.graph.graph_builder import build_graph
    print("Graph compiled successfully")
except Exception:
    traceback.print_exc()
    sys.exit(1)

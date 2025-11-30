from cognita.graph.graph_builder import get_cognita_graph

# Expose the graph as a variable named 'graph'
# This is what langgraph.json points to: "./cognita/graph/agent.py:graph"
graph = get_cognita_graph()

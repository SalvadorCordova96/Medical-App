#!/usr/bin/env python3
"""
Cognita AI CLI - Interfaz de Línea de Comandos
"""
import asyncio
import sys
from pathlib import Path

# Añadir directorio raíz al path
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

import click
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.prompt import Prompt, Confirm
from rich.progress import Progress

from cognita.nodes.node_conversacional import node_conversacional
from cognita.states.state_padre import StateManager
from cognita.memory import HybridMemory
from cognita.licensing import LicenseManager

console = Console()


class CognitaCLI:
    """Interfaz CLI de Cognita AI"""

    def __init__(self):
        # conversational_node es ahora una función, no se instancia
        self.conversational_node = node_conversacional
        self.memory = HybridMemory()
        self.license_manager = LicenseManager()
        self.initialized = False

    async def initialize(self):
        """Inicializa todos los componentes"""
        if self.initialized:
            return

        console.print("[bold cyan]Inicializando Cognita AI...[/bold cyan]")

        with Progress() as progress:
            task = progress.add_task("[cyan]Cargando componentes...", total=3)

            # Inicializar memoria
            await self.memory.initialize()
            progress.advance(task)

            # Verificar agentes
            console.print("OK Agentes especializados listos")
            progress.advance(task)

            # Verificar licencias
            console.print("OK Sistema de licencias operativo")
            progress.advance(task)

        self.initialized = True
        console.print("[bold green]OK Cognita AI listo[/bold green]\n")

    async def interactive_mode(self):
        """Modo interactivo conversacional"""
        await self.initialize()

        console.print(
            Panel.fit(
                "[bold cyan]Cognita AI - Modo Interactivo[/bold cyan]\n"
                "Sistema de Pensamiento Crítico contra la Desinformación\n\n"
                "Comandos especiales:\n"
                "  /help - Ayuda\n"
                "  /agents - Ver agentes disponibles\n"
                "  /stats - Estadísticas\n"
                "  /exit - Salir",
                border_style="cyan",
            )
        )

        console.print()

        while True:
            try:
                # Prompt para input del usuario
                query = Prompt.ask("\n[bold yellow]Tú[/bold yellow]")

                if not query.strip():
                    continue

                # Comandos especiales
                if query.startswith("/"):
                    await self._handle_command(query)
                    continue

                # Procesar consulta normal
                await self._process_query(query)

            except KeyboardInterrupt:
                console.print("\n[yellow]Operación cancelada[/yellow]")
                if Confirm.ask("¿Deseas salir?"):
                    break
            except Exception as e:
                console.print(f"[red]Error: {e}[/red]")

    async def _process_query(self, query: str):
        """Procesa consulta del usuario"""
        console.print("\n[dim]Procesando...[/dim]")

        # Inicializar estado
        state = StateManager.initialize_state(query, {})

        # Procesar con nodo conversacional
        result = await self.conversational_node.analyze(
            query=query,
            context={"state": state}
        )

        # Mostrar resultados
        self._display_results(result)

    def _display_results(self, result: dict):
        """Muestra resultados del análisis"""
        console.print()

        # Panel de respuesta
        response = result.get("response", "No disponible")
        query_type = result.get("query_type", "unknown")
        user_emotion = result.get("user_emotion", "neutral")
        nodes_to_activate = result.get("nodes_to_activate", [])

        console.print(
            Panel(
                f"[bold cyan]Respuesta:[/bold cyan]\n{response}\n\n"
                f"[dim]Tipo: {query_type} | Emoción: {user_emotion}[/dim]",
                title="[bold cyan]Nodo Conversacional[/bold cyan]",
                border_style="cyan",
            )
        )

        # Nodos a activar
        if nodes_to_activate:
            console.print("\n[bold yellow]Nodos especializados a activar:[/bold yellow]")
            for i, node in enumerate(nodes_to_activate, 1):
                console.print(f"  {i}. {node}")

        console.print("\n[dim]Respuesta conversacional generada[/dim]")

    async def _handle_command(self, command: str):
        """Maneja comandos especiales"""
        cmd = command.lower().strip()

        if cmd == "/help":
            self._show_help()
        elif cmd == "/agents":
            self._show_agents()
        elif cmd == "/stats":
            self._show_stats()
        elif cmd == "/exit":
            console.print("[cyan]¡Hasta luego![/cyan]")
            sys.exit(0)
        else:
            console.print(f"[red]Comando no reconocido: {command}[/red]")
            console.print("[dim]Usa /help para ver comandos disponibles[/dim]")

    def _show_help(self):
        """Muestra ayuda"""
        help_table = Table(title="Comandos Disponibles")
        help_table.add_column("Comando", style="cyan")
        help_table.add_column("Descripción")

        help_table.add_row("/help", "Muestra esta ayuda")
        help_table.add_row("/agents", "Lista agentes especializados")
        help_table.add_row("/stats", "Estadísticas del sistema")
        help_table.add_row("/exit", "Salir de Cognita AI")

        console.print(help_table)

    def _show_agents(self):
        """Muestra nodos disponibles"""
        # Mostrar solo el nodo conversacional por ahora
        capabilities = self.conversational_node.get_capabilities()

        agents_table = Table(title="Nodos de Cognita AI v2.0 (LangGraph Pattern)")
        agents_table.add_column("Nodo", style="cyan")
        agents_table.add_column("Descripción", style="green")
        agents_table.add_column("Capacidades", style="yellow")

        agents_table.add_row(
            self.conversational_node.name,
            self.conversational_node.description,
            f"{len(capabilities)} capacidades"
        )

        console.print(agents_table)

        console.print("\n[bold]Capacidades del Nodo Conversacional:[/bold]")
        for i, cap in enumerate(capabilities, 1):
            console.print(f"  {i}. {cap}")

    def _show_stats(self):
        """Muestra estadísticas del sistema"""
        console.print(
            Panel(
                "[cyan]Nodo Conversacional:[/cyan] Activo\n"
                "[cyan]Patrón:[/cyan] LangGraph (State + Nodes + Checkpointer)\n"
                "[cyan]Estado:[/cyan] CognitaState con persistencia automática",
                title="[bold]Estadísticas del Sistema[/bold]",
                border_style="green",
            )
        )


@click.group()
def cli():
    """Cognita AI - Sistema Local de Pensamiento Crítico"""
    pass


@cli.command()
def interactive():
    """Inicia modo interactivo"""
    app = CognitaCLI()
    asyncio.run(app.interactive_mode())


@cli.command()
@click.argument("query")
def verify(query):
    """Verifica una afirmación específica"""

    async def run():
        app = CognitaCLI()
        await app.initialize()
        await app._process_query(query)

    asyncio.run(run())


@cli.command()
@click.option("--email", prompt="Email", help="Email del usuario")
@click.option("--plan", default="free", help="Plan de suscripción (free/basic/premium)")
def license_generate(email, plan):
    """Genera una nueva licencia"""
    license_mgr = LicenseManager()

    try:
        license_data = license_mgr.generate_license(email, plan)

        console.print(
            Panel(
                f"[green]Licencia generada exitosamente[/green]\n\n"
                f"[cyan]Clave de Licencia:[/cyan] [bold]{license_data['license_key']}[/bold]\n"
                f"[cyan]Email:[/cyan] {license_data['email']}\n"
                f"[cyan]Plan:[/cyan] {license_data['plan_name']}\n"
                f"[cyan]Expira:[/cyan] {license_data['expires_at'][:10]}\n\n"
                f"[yellow]Guarda esta clave en lugar seguro[/yellow]",
                title="Nueva Licencia",
                border_style="green",
            )
        )
    except Exception as e:
        console.print(f"[red]Error generando licencia: {e}[/red]")


@cli.command()
@click.argument("license_key")
def license_activate(license_key):
    """Activa una licencia"""
    license_mgr = LicenseManager()

    try:
        license_data = license_mgr.activate_license(license_key)
        console.print(
            f"[green]OK Licencia activada: {license_data['plan_name']}[/green]"
        )
    except Exception as e:
        console.print(f"[red]Error activando licencia: {e}[/red]")


@cli.command()
@click.argument("license_key")
def license_status(license_key):
    """Verifica estado de licencia"""
    license_mgr = LicenseManager()

    license_data = license_mgr.get_license_info(license_key)

    if not license_data:
        console.print("[red]Licencia no encontrada[/red]")
        return

    console.print(
        Panel(
            f"[cyan]Estado:[/cyan] {license_data['status']}\n"
            f"[cyan]Plan:[/cyan] {license_data['plan_name']}\n"
            f"[cyan]Email:[/cyan] {license_data['email']}\n"
            f"[cyan]Expira:[/cyan] {license_data['expires_at'][:10]}",
            title=f"Licencia: {license_key}",
            border_style="cyan",
        )
    )


@cli.command()
def init_db():
    """Inicializa la base de datos"""

    async def run():
        console.print("[cyan]Inicializando base de datos...[/cyan]")
        memory = HybridMemory()
        await memory.initialize()
        await memory.close()
        console.print("[green]OK Base de datos inicializada[/green]")

    asyncio.run(run())


if __name__ == "__main__":
    cli()

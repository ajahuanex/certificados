import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CertificadosService, Evento } from '../../core/services/certificados.service';
import { ModalEvento } from '../modal-evento/modal-evento';

@Component({
  selector: 'app-eventos-lista',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatButtonModule, MatIconModule, MatDialogModule],
  templateUrl: './lista.html',
  styleUrl: './lista.scss'
})
export class Lista implements OnInit {
  private certificadosService = inject(CertificadosService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  eventos = signal<Evento[]>([]);
  displayedColumns: string[] = ['index', 'nombre', 'fecha_evento', 'horas_cronologicas', 'organizador', 'acciones'];

  async ngOnInit() {
    await this.loadEventos();
  }

  async loadEventos() {
    try {
      const data = await this.certificadosService.getEventos();
      this.eventos.set(data);
    } catch (e: any) {
      this.snackBar.open('Error al cargar eventos: ' + e.message, 'Cerrar', { duration: 3000 });
    }
  }

  openModal(evento?: Evento) {
    const ref = this.dialog.open(ModalEvento, {
      width: '500px',
      data: evento || null,
      disableClose: true
    });

    ref.afterClosed().subscribe(res => {
      if (res) this.loadEventos();
    });
  }

  async deleteEvento(id: string) {
    if (confirm('¿Eliminar este evento/curso?')) {
      try {
        await this.certificadosService.deleteEvento(id);
        this.snackBar.open('Evento eliminado', 'Cerrar', { duration: 3000 });
        await this.loadEventos();
      } catch (e: any) {
        this.snackBar.open('Error: ' + e.message, 'Cerrar', { duration: 3000 });
      }
    }
  }
}


import { Component, inject, OnInit, signal, computed } from '@angular/core';
// Borrado el import incorrecto de CommonModule desde @angular/forms
import { OperadorService } from '../../core/services/operador.service';
import { AuthService } from '../../core/services/auth.service';
import { RecordModel } from 'pocketbase';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ModalOperador } from '../modal-operador/modal-operador';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { CommonModule as NgCommonModule } from '@angular/common';

@Component({
  selector: 'app-operadores-lista',
  standalone: true,
  imports: [
    NgCommonModule,
    MatTableModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatInputModule,
    MatFormFieldModule
  ],
  templateUrl: './lista.component.html',
  styleUrl: './lista.component.scss'
})
export class ListaComponent implements OnInit {
  private operadorService = inject(OperadorService);
  private authService = inject(AuthService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  operadores = signal<RecordModel[]>([]);
  searchTerm = signal<string>('');
  isLoading = signal<boolean>(true);

  filteredOperadores = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const list = this.operadores();
    if (!term) return list;
    return list.filter(op => 
       (op['nombre']?.toLowerCase() || '').includes(term) || 
       (op['dni'] || '').includes(term) || 
       (op['perfil']?.toLowerCase() || '').includes(term)
    );
  });
  
  displayedColumns: string[] = ['dni', 'nombre', 'perfil', 'acciones'];

  async ngOnInit() {
    if (this.authService.currentUser()?.['perfil'] !== 'ADMINISTRADOR') {
      this.snackBar.open('Acceso denegado: Se requiere perfil ADMINISTRADOR', 'Cerrar', { duration: 5000 });
      // El sidebar ya oculta el link, esto es seguridad adicional
      return;
    }
    await this.loadData();
  }

  async loadData() {
    this.isLoading.set(true);
    try {
      const data = await this.operadorService.getOperadores();
      this.operadores.set(data);
    } catch (e: any) {
      this.snackBar.open('Error al cargar operadores: ' + e.message, 'Cerrar', { duration: 4000 });
    } finally {
      this.isLoading.set(false);
    }
  }

  openModal(operador?: RecordModel) {
    const dialogRef = this.dialog.open(ModalOperador, {
      width: '500px',
      data: operador ? { ...operador } : null,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === true) {
        this.loadData();
      }
    });
  }

  async deleteOperador(id: string) {
    if (this.authService.currentUser()?.['id'] === id) {
       this.snackBar.open('No puedes eliminarte a ti mismo', 'Cerrar', { duration: 3000 });
       return;
    }

    if (confirm('¿Está seguro de que desea eliminar este operador?')) {
      this.isLoading.set(true);
      try {
        await this.operadorService.deleteOperador(id);
        this.snackBar.open('Operador eliminado', 'Cerrar', { duration: 3000 });
        await this.loadData();
      } catch (e: any) {
        this.snackBar.open('Error al eliminar: ' + e.message, 'Cerrar', { duration: 4000 });
        this.isLoading.set(false);
      }
    }
  }
}

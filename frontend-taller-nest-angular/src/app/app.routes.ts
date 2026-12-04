import { Routes } from '@angular/router';
import { authGuard } from './core/auth-guard';
import { Galeria } from './pages/galeria/galeria';
import { Login } from './pages/login/login';
import { NuevaFoto } from './pages/nueva-foto/nueva-foto';
import { Registro } from './pages/registro/registro';

export const routes: Routes = [
  { path: '', component: Galeria },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'fotos/nueva', component: NuevaFoto, canActivate: [authGuard] },
  { path: '**', redirectTo: '' },
];

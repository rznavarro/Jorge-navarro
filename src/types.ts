import React from 'react';

export interface JorgeConfig {
  apiKey: string;
  nombre: string;
  nivel: string;
  modelo: string;
}

export interface EjercicioResuelto {
  id: string;
  materia: string;
  imagenBase64: string;
  solucion: string;
  fecha: string;
}

export interface ConceptoEstudiado {
  id: string;
  titulo: string;
  explicacion: string;
  fecha: string;
}

export const STORAGE_KEYS = {
  CONFIG: 'jorge_config',
  HISTORIAL: 'jorge_historial',
  CONCEPTOS: 'jorge_conceptos',
  CODIGOS: 'jorge_codigos',
};

export const MATERIAS = ['MATEMÁTICAS', 'FÍSICA', 'PYTHON', 'OTRO'];

export const FORMULAS_DATA = {
  'CÁLCULO': [
    {
      seccion: 'Derivadas Fundamentales',
      items: [
        { nombre: 'Regla de la potencia', formula: '$\\frac{d}{dx}(x^n) = n \\cdot x^{n-1}$', desc: 'Derivada de una potencia de x' },
        { nombre: 'Derivada exponencial', formula: '$\\frac{d}{dx}(e^x) = e^x$', desc: 'La función cuya derivada es ella misma' },
        { nombre: 'Derivada logarítmica', formula: '$\\frac{d}{dx}(\\ln x) = \\frac{1}{x}$', desc: 'Derivada del logaritmo natural' },
      ]
    },
    {
      seccion: 'Reglas de Derivación',
      items: [
        { nombre: 'Regla del producto', formula: '$(f \\cdot g)\' = f\'g + fg\'$', desc: 'Derivada de un producto de funciones' },
        { nombre: 'Regla del cociente', formula: '$(f/g)\' = \\frac{f\'g - fg\'}{g^2}$', desc: 'Derivada de una división de funciones' },
        { nombre: 'Regla de la cadena', formula: '$(f(g(x)))\' = f\'(g(x)) \\cdot g\'(x)$', desc: 'Derivada de una función compuesta' },
      ]
    }
  ],
  'FÍSICA': [
    {
      seccion: 'Mecánica Clásica',
      items: [
        { nombre: 'Segunda ley de Newton', formula: '$\\vec{F} = m \\cdot \\vec{a}$', desc: 'Fuerza es igual a masa por aceleración' },
        { nombre: 'Trabajo', formula: '$W = F \\cdot d \\cdot \\cos \\theta$', desc: 'Energía transferida por una fuerza' },
        { nombre: 'Energía cinética', formula: '$E_c = \\frac{1}{2}mv^2$', desc: 'Energía debida al movimiento' },
      ]
    }
  ],
  'ESTÁTICA': [
    {
      seccion: 'Equilibrio Estático',
      items: [
        { nombre: 'Suma de fuerzas', formula: '$\\sum \\vec{F} = 0$', desc: 'Condición de equilibrio traslacional' },
        { nombre: 'Suma de momentos', formula: '$\\sum \\vec{M} = 0$', desc: 'Condición de equilibrio rotacional' },
      ]
    }
  ]
};

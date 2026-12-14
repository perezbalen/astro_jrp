---
lang: es
sourceLang: en
translationKey: 5d2fdab6-7a7d-4cc6-80e3-a3eabff7fa50
title: Puzzle Blueprint
description: Editor web de diagramas de dependencias para planificar los acertijos, obstáculos, pistas y recompensas de una aventura gráfica.
date: 2026-09-13
categories:
projectUrl: https://joserafaelperez.com/apps/puzzle-blueprint/
status:
hideTOC: true
draft: false
image: dependency.jpg
tags:
  - videogames
---
## Puzzle Blueprint

Puzzle Blueprint es un editor visual que le permite trazar las dependencias entre los distintos elementos de un acertijo en una aventura gráfica. Se basa en los **_Puzzle Dependency Charts_** que Ron Gilbert y otros diseñadores de Lucasfilm Games usaron para crear sus aventuras gráficas clásicas.

Un **diagrama de dependencias** muestra cómo se relacionan las piezas de un acertijo. Una guía paso a paso describe una secuencia de acciones. El diagrama, en cambio, muestra qué debe hacer, encontrar, aprender o cambiar el jugador para que se abran nuevas posibilidades.

Por ejemplo, el jugador tiene que abrir una puerta cerrada con llave. Para conseguir la llave, quizá tenga que distraer a un personaje. Y para distraerlo, tal vez deba resolver otro problema en otro lugar. El diagrama le permite ver todas esas dependencias de un vistazo.

Esto resulta especialmente útil en el **diseño de acertijos al estilo de LucasArts**, donde el jugador suele tener varios problemas por resolver y puede elegir por cuál empezar. Las distintas ramas de un acertijo pueden avanzar en paralelo, cruzarse y luego converger. Con el diagrama puede evaluar si la estructura le da suficiente libertad al jugador o si el acertijo se ha vuelto demasiado lineal.

También puede detectar cuellos de botella, dependencias circulares, callejones sin salida, pasos innecesarios o situaciones en las que espera que el jugador deduzca algo sin darle suficientes pistas.

En 2014, Ron Gilbert explicó el método original en su artículo [_Puzzle Dependency Charts_](https://grumpygamer.com/puzzle_dependency_charts/?utm_source=chatgpt.com), publicado en Grumpy Gamer. Si es la primera vez que diseña acertijos de esta manera, le recomiendo empezar por ahí.

Puzzle Blueprint parte de esa idea y le ayuda a organizar objetivos, obstáculos, pistas, objetos, lugares, acciones e interacciones con los personajes. También le muestra cómo se relacionan entre sí.

El editor funciona como una aplicación independiente en el navegador. Los grafos se guardan en el propio navegador y también puede exportarlos en formato JSON, SVG o PNG.

### Fase alfa

Puzzle Blueprint sigue en **fase alfa**. El desarrollo apenas comienza, así que es posible que algunas funciones fallen. Y seguro que todavía hay _bugs_ que no he encontrado.

La forma de guardar o exportar los grafos puede cambiar de una versión a otra. Por eso, le recomiendo exportar los grafos importantes en formato JSON para tener una copia de respaldo y no depender únicamente del almacenamiento del navegador.

<a href="https://joserafaelperez.com/es/apps/puzzle-blueprint/" class="no-styling no-underline" target="_blank"><button class="btn btn-primary w-full">  
    Puzzle Blueprint
  </button></a>

---
title: Estructura de los acertijos en las aventuras gráficas
date: 2025-12-09
description: Al volver a jugar Full Throttle, me di cuenta de que mis acertijos se habían vuelto innecesariamente complejos. Su lógica enredada dificultaba el desarrollo y me hacía dudar de que fueran entretenidos.
tags:
  - videogames
image: full-throttle-1.jpg
imageAlt: ""
imageOG: false
hideCoverImage: false
hideTOC: false
targetKeyword: ""
draft: false
thumbnail: posts/thumbnails/resized/3ce214ec5c1e7828d5c2d86bdc991e3b_86cf658e.webp
sourceLang: en
translationKey: 8babe8f8-eb00-4175-b3df-a17ad6bed1da
lang: es
---
## La estructura de Full Throttle

Hace poco volví a jugar Full Throttle y me di cuenta de algo importante sobre mi manera de diseñar. Mis acertijos se habían vuelto innecesariamente complejos. Su lógica enredada dificultaba el desarrollo y me hacía dudar de que fueran entretenidos. ¿Estaba creando experiencias interesantes o solo obstáculos complicados?

Decidí volver a estudiar los juegos de antes. Al tomar notas sobre el trabajo de Tim Schafer en “Full Throttle”, encontré que al menos en algunas partes sigue una estructura particular. No sé si fue deliberada ni si el equipo la usaba siempre, pero me ayudó a entender cómo escribir un acertijo que atrape al jugador y haga avanzar la historia.

Esta es la estructura:

## Estructura del acertijo:

1. **Planteamiento**: La escena inicial presenta el entorno, los elementos clave y el contexto del acertijo.
2. **Objetivo**: Una meta clara que el jugador debe alcanzar para avanzar.
3. **Plan obvio**: La solución directa que funcionaría en la vida real.
4. **Obstáculo**: Lo que impide que funcione el plan obvio.
5. **El verdadero acertijo**: Se revela que el desafío consiste en superar ese obstáculo en particular.
6. **Pista**: Un indicio sutil que orienta al jugador hacia la solución correcta.
7. **Plan equivocado**: Una solución lógica, pero incorrecta, que el jugador podría intentar.
8. **Por qué falla**: La razón lógica por la que ese plan no funciona.
9. **Buen plan**: La solución creativa que sí resuelve el acertijo.
10. **Éxito**: El resultado satisfactorio de resolverlo.

Veamos cada elemento.

Voy a usar ejemplos de la segunda sección de Full Throttle, cuando Maureen ayuda a Ben a arreglar su moto. Si quiere refrescar la memoria, puede volver a jugar esa parte.

### **Planteamiento**:

![](full-throttle-1.jpg)
<!-- No image comment -->

Al jugador se le presenta una situación que establece el contexto y el entorno del acertijo. La escena introduce los elementos, personajes u objetos que servirán para resolverlo. También fija una atmósfera y ofrece los antecedentes necesarios para entender el desafío.

En esencia, usted está en _este_ lugar y _esto_ es lo que el lugar le ofrece.

Las aventuras gráficas hacen avanzar la trama mediante acertijos. Lo ideal es que cada uno tenga algo que ver con lo que está pasando en la historia. El planteamiento explica por qué lo que estamos haciendo aquí importa para la trama.

1. **Ejemplo 1, entrar a la estación de servicio**: Al comienzo, el jugador descubre que necesita gasolina para la moto. Al llegar a la estación, encuentra una cerca eléctrica y una puerta con candado. Al otro lado alcanza a ver una torre con un tanque de gasolina arriba.
2. **Ejemplo 2, la torre de gasolina**: El jugador necesita gasolina para la moto. Al entrar a la estación, que está muy vigilada, ve una escalera que lleva hasta el tanque en lo alto de la torre. Si mira con atención, también encontrará dónde esconderse.
3. **Ejemplo 3, el remolque**: El jugador necesita un soplete. Ben encuentra un remolque y ve por la ventana a un tipo que está usando uno.
4. **Ejemplo 4, el deshuesadero**: El jugador busca una horquilla de motocicleta y el deshuesadero es el lugar lógico para encontrarla. Cuando llega, está cerrado. Hay una cadena que abre el portón principal al halarla.

### **Objetivo**:

El juego deja claro qué quiere el personaje y qué debe conseguir o hacer el jugador para avanzar. Esa meta impulsa el acertijo y le da al jugador una dirección.

La historia debe establecer un objetivo razonable. Supongamos que el jugador necesita entrar a una habitación. Debe quedar claro por qué quiere entrar, por ejemplo, para hablar con alguien. El objetivo inmediato es llegar al interior de la habitación.

1. **Ejemplo 1, entrar a la estación de servicio**: Al mirar la escena, el personaje dice que la torre contiene la gasolina que necesita para la moto. Como está al otro lado de la cerca, la meta queda clara: encontrar cómo cruzar para llegar al combustible.
2. **Ejemplo 2, la torre de gasolina**: Una vez que ha cruzado la barrera del ejemplo anterior, el jugador debe subir por la escalera hasta el tanque para sacar gasolina.
3. **Ejemplo 3, el remolque**: El jugador necesita conseguir el soplete que tiene el tipo.
4. **Ejemplo 4, el deshuesadero**: El jugador necesita entrar al deshuesadero.

### **Plan obvio**:

La escena ofrece una solución directa que el jugador probaría primero. Es sencilla, parece lógica dentro de las reglas del juego y normalmente funcionaría en la vida real. Cuando falla, le ayuda a entender la complejidad del acertijo.

Sin obstáculos, el jugador no tendría que pensar mucho para lograr su objetivo. La mayor parte del tiempo conseguimos las cosas por la vía directa. Si quiere entrar a una habitación, el jugador pasa por la puerta. Es la forma más sencilla y evidente de entrar.

1. **Ejemplo 1, entrar a la estación de servicio**: Hay una puerta que lleva directamente al lado de la cerca donde queda la torre. Lo obvio es abrirla y pasar.
2. **Ejemplo 2, la torre de gasolina**: Para sacar gasolina, lo obvio es subir por la escalera hasta el tanque.
3. **Ejemplo 3, el remolque**: Entrar y quitarle el soplete al tipo. Si el jugador toca, el tipo se acerca a la puerta.
4. **Ejemplo 4, el deshuesadero**: Halar la cadena para abrir el portón y entrar.

### **Obstáculo**:

Al intentar la solución obvia, el jugador se encuentra con algo que le impide seguir por ese camino. Ahí aparece el verdadero acertijo. ¿Cómo alcanzar el objetivo si la solución más evidente es imposible?

Una historia con acertijos necesita obstáculos y conflicto. Queremos entrar a una habitación, pero la puerta está cerrada con llave. ¿Y ahora qué hacemos?

El obstáculo también debe tener sentido en la historia. ¿Por qué está cerrada la puerta? Tal vez la persona adentro tiene miedo. Si la traba se siente forzada, el acertijo también.

1. **Ejemplo 1, entrar a la estación de servicio**: Al intentar abrir la puerta, el jugador descubre que tiene candado. Debe encontrar cómo abrirlo o buscar otra entrada.
2. **Ejemplo 2, la torre de gasolina**: Al tocar la escalera se activa una alarma. Los guardias llegan en un vehículo volador. El personaje huye mientras le disparan.
3. **Ejemplo 3, el remolque**: El tipo del soplete se acerca a la puerta, pero no la abre. Se queda adentro, fuera del alcance del jugador.
4. **Ejemplo 4, el deshuesadero**: Para pasar por el portón hay que caminar hacia él, lo que obliga a soltar la cadena. En cuanto la suelta, el portón se cierra demasiado rápido para pasar corriendo.

### **El verdadero acertijo:**

El acertijo consiste en superar el obstáculo que se interpone entre el jugador y su objetivo. Solo al presentar ese obstáculo queda claro qué hay que resolver. Hay que abrir una puerta en particular, cerrada de una manera particular, con las herramientas que el jugador tiene a mano. Cada puerta cerrada plantea un acertijo distinto si el obstáculo también es distinto.

Una vez que conoce el obstáculo, el jugador espera que superarlo le permita alcanzar el objetivo y avanzar en la historia.

1. **Ejemplo 1, entrar a la estación de servicio**: ¿Cómo abro esta puerta?
2. **Ejemplo 2, la torre de gasolina**: ¿Cómo paso sin que me detengan los guardias?
3. **Ejemplo 3, el remolque**: ¿Cómo llego hasta el tipo que está adentro?
4. **Ejemplo 4, el deshuesadero**: ¿Cómo mantengo abierto el portón?

### **Pista**:

![](full-throttle-2.jpg)
<!-- No image comment -->

El obstáculo aparece junto con un indicio que orienta al jugador hacia la solución. Al mostrarle qué no funciona, el juego le sugiere discretamente dónde buscar.

Un acertijo entretenido, en vez de limitarse a decir “abra la puerta”, dice “no sé dónde está la llave”. Dar una pista al presentar el acertijo ayuda a encontrar el camino y evita la frustración de probar un montón de cosas que casi nunca van a funcionar.

1. **Ejemplo 1, entrar a la estación de servicio:** El personaje dice que necesita encontrar cómo abrir el candado. El comentario centra la atención del jugador en el candado y aparta la cerca eléctrica como foco del problema.
2. **Ejemplo 2, la torre de gasolina**: El vehículo volador tiene motor, así que debe tener un tanque de gasolina.
3. **Ejemplo 3, el remolque**: El tipo habla con la cara pegada a la mirilla. Sin darse cuenta, se pone justo donde lo golpearía la puerta si se abriera de golpe. La cinemática llama la atención del jugador sobre esa posición.
4. **Ejemplo 4, el deshuesadero**: La cadena sube hasta lo alto del muro. Su movimiento está conectado al del portón.

### **Plan equivocado**:

Si pasa por alto la pista, el jugador todavía puede imaginar una forma lógica y evidente de superar el obstáculo y alcanzar el objetivo. Es natural probarla, porque parece una solución razonable. Sin embargo, falla.

Hay cosas que tiene todo el sentido intentar ante un acertijo. Si la puerta está cerrada, uno puede tratar de tumbarla o tocar para que alguien abra. Si bastara con eso, no habría acertijo. Al igual que el plan obvio, estos intentos fallan por razones propias de la situación.

Un buen acertijo exige dar con una alternativa creativa porque las soluciones sencillas tienen una razón para fallar. El jugador debe poder entender esa razón dentro del juego.

1. **Ejemplo 1, entrar a la estación de servicio**: El jugador puede intentar tumbar la puerta de una patada, como hizo con otras puertas, pero esta es demasiado resistente.
2. **Ejemplo 2, la torre de gasolina**: Si el jugador intenta subir mientras los guardias patrullan, siempre lo ven.
3. **Ejemplo 3, el remolque**: Si el tipo se aleja de la puerta, el jugador puede abrirla de una patada y entrar. Adentro no encuentra al tipo ni el soplete.
4. **Ejemplo 4, el deshuesadero**: El jugador puede intentar fijar la cadena en la posición de apertura, pero no hay dónde amarrarla ni cómo sujetarla.

### **Por qué falla**:

El plan equivocado falla porque el acertijo tiene otra solución. La razón debe ser lógica y la explicación tiene que convencer al jugador. Antes de intentarlo, él todavía no sabe que escogió un mal plan.

Pocas cosas frustran tanto como recibir un “No puedo hacer eso” genérico cuando lo que se está intentando tiene sentido. Explique por qué falla cada plan. Son respuestas razonables a la situación, aunque no sean las que resuelven el acertijo. Para que no se note la mano del diseñador, lo mejor es mostrar qué impide que funcionen.

En un juego de acertijos, el jugador busca lógica. Haga de la lógica su principio de diseño.

1. **Ejemplo 1, entrar a la estación de servicio**: El jugador puede patear la puerta, pero es demasiado sólida para abrirla a la fuerza. Ben lo dice en voz alta.
2. **Ejemplo 2, la torre de gasolina**: Los guardias siempre ven al personaje subir por la escalera y no hay forma de evitar que se dispare la alarma.
3. **Ejemplo 3, el remolque**: Si patea la puerta cuando el tipo se ha retirado, el jugador no lo encuentra ni encuentra el soplete. Parece haber una puerta secreta hacia un sótano, pero desde allí no se ve dónde está.
4. **Ejemplo 4, el deshuesadero**: La cadena no se puede mantener en posición de apertura. Cada vez que el jugador la suelta, regresa a su posición inicial y cierra el portón.

### **Buen plan**:

![](full-throttle-3.jpg)
<!-- No image comment -->

La solución exige pensar de manera creativa dentro de la lógica de la situación. Tenga en cuenta las herramientas del personaje, la pista y las razones por las que fallaron los intentos anteriores.

Me gusta pensar en esto como “pista + plan equivocado”. ¿Por qué esta puerta cerrada solo puede abrirse de esta manera? Cuando encuentre la solución, al jugador le debe parecer obvia e inevitable, como un buen giro narrativo. Y, como en un giro, para que funcione hay que prepararlo. Dar la pista después de mostrar el obstáculo ayuda a que el jugador piense: “Cómo no lo vi desde el principio”.

Resolver el acertijo significa superar el obstáculo. Separe las dos cosas: el objetivo es lo que el jugador quiere lograr y el obstáculo es lo que se lo impide.

1. **Ejemplo 1, entrar a la estación de servicio**: El jugador quiere cruzar la cerca para llegar a la gasolina. La única puerta tiene candado y no cede a la fuerza. La pista sugiere que debe abrir el candado. En otro lugar del juego hay una ganzúa. Usarla para abrir el candado resuelve el acertijo.
2. **Ejemplo 2, la torre de gasolina**: El jugador necesita gasolina. Puede conseguirla del vehículo de los guardias mientras ellos están distraídos buscándolo. _(Vi que el juego desvía así la atención varias veces. Al principio parece que para llegar a la meta hay que hacer una cosa, cuando la solución pasa por hacer otra.)_
3. **Ejemplo 3, el remolque**: El jugador debe patear la puerta mientras el tipo está al otro lado. La puerta lo golpea en la cara y lo deja inconsciente.
4. **Ejemplo 4, el deshuesadero**: Si el jugador pone un candado en el portón, este ya no se abre. Al halar la cadena, tampoco se mueve, porque está conectada al portón. La cadena, que antes bajaba al halarla, se convierte en un apoyo firme para que Ben trepe por el muro.

### **Éxito**:

Cuando el jugador resuelve el acertijo, puede avanzar. El resultado debe sentirse como una consecuencia natural de lo que hizo y ofrecer una señal clara de que lo resolvió.

Ya superó el obstáculo y la meta queda al alcance. En un acertijo sencillo, el jugador la consigue y la historia sigue. En uno más complejo, lo que consigue es pasar a la siguiente etapa. Los ejemplos 1 y 2 son dos etapas del mismo acertijo: conseguir gasolina para la moto.

1. **Ejemplo 1, entrar a la estación de servicio**: Al abrir el candado, el jugador pasa al otro lado de la cerca y llega a la torre.
2. **Ejemplo 2, la torre de gasolina**: El jugador consigue la gasolina que necesita para arreglar la moto.
3. **Ejemplo 3, el remolque**: El jugador entra, encuentra al tipo inconsciente y ve abierta la puerta secreta. Baja al sótano y recoge el soplete.
4. **Ejemplo 4, el deshuesadero**: El jugador logra entrar trepando por el muro. Una vez adentro lo espera otro acertijo.

## Reflexiones finales

![](full-throttle-4.jpg)
<!-- No image comment -->

Algo que he notado es que entre el obstáculo y el éxito suele haber poca distancia. Por lo general, basta con que el personaje haga una o dos cosas para alcanzar su objetivo.

Los acertijos de varios pasos se dividen en objetivos más pequeños. En esta sección Ben quiere arreglar su moto, pero el juego reparte esa meta en tres tareas: conseguir gasolina, una horquilla y un soplete. Cada búsqueda tiene pocos pasos. Cuando conoce la solución, puede resolver la mayoría de estos acertijos con muy pocos clics.

También es raro tener que ir lejos de la habitación o de la zona donde aparece el acertijo. Casi todo lo que se necesita está cerca, dentro de lo razonable. Hacer que el jugador recoja al comienzo un objeto que solo usará al final suele ser una mala decisión. No sé en su caso, pero yo he resuelto acertijos así cuando, de pura frustración, me pongo a probar cada objeto del inventario con todos los demás. Dar con la solución por ensayo y error al azar deja poco gusto.

## Conclusión

No sé si Tim Schafer y su equipo usaron esta estructura a propósito. Tal vez quien diseñó los acertijos de esta sección siguió los pasos por intuición. No he encontrado documentación que sugiera que LucasArts manejaba una plantilla parecida a los diez pasos anteriores. Y reconozco que, en algunos puntos, tuve que forzar un poco la lectura para que todos los acertijos encajaran.

Mi propósito era estudiar lo que hizo LucasArts para encontrar una manera de trabajar que me sirviera: una guía para escribir acertijos que atrapen al jugador en una aventura gráfica. En ese sentido, creo que lo conseguí. Al ponerla en práctica encontré que pide algunos ajustes, pero me funciona bastante bien. Además, encaja muy bien con la estructura narrativa de una escena dramática.

Si algún día habilito los comentarios de esta entrada, cuénteme si esta estructura le funciona.

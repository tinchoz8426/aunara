// Pestaña "Ayuda": controles y cómo funciona la oficina.
import { backend } from '../backend/index.js';
import { SEAT_STATUS } from '../game/engine.js';

const K = ({ children }) => <kbd>{children}</kbd>;

function Section({ icon, title, children }) {
  return (
    <section className="help-card pixel-box">
      <h2><span className="help-icon">{icon}</span> {title}</h2>
      {children}
    </section>
  );
}

export default function Help({ isAdmin, onGoOffice }) {
  return (
    <main className="help">
      <div className="help-head">
        <h1>Ayuda</h1>
        <button className="btn small" onClick={onGoOffice}>▶ Ir a la oficina</button>
      </div>

      <div className="help-grid">
        <Section icon="🎮" title="Controles">
          <dl className="keys">
            <dt><K>W</K><K>A</K><K>S</K><K>D</K> o las flechas</dt>
            <dd>Moverse</dd>
            <dt><K>E</K> (o <K>Espacio</K> / <K>Enter</K>)</dt>
            <dd>Usar lo que tenés enfrente, o comer / tomar lo que tenés en la mano</dd>
            <dt><K>+</K> <K>-</K> o la rueda del mouse</dt>
            <dd>Acercar y alejar la cámara</dd>
            <dt><K>0</K></dt>
            <dd>Volver al zoom normal</dd>
            <dt><K>1</K> a <K>8</K></dt>
            <dd>Reacciones rápidas sobre tu personaje</dd>
            <dt><K>T</K></dt>
            <dd>Abrir / cerrar el chat. Mientras escribís, <K>Esc</K> lo cierra.</dd>
            <dt><K>R</K></dt>
            <dd>Abrir / cerrar el menú de reacciones y emojis</dd>
            <dt><K>Esc</K></dt>
            <dd>Cerrar el chat y el menú de emojis</dd>
          </dl>
          <p className="muted">
            En el celular: el pad de flechas y el botón <K>E</K> aparecen abajo a la derecha; con dos dedos hacés zoom.
            La cámara siempre sigue a tu personaje.
          </p>
        </Section>

        <Section icon="🟩" title="La oficina sigue activa">
          <p>
            Podés ir a <b>Mi personaje</b>, <b>Mi escritorio</b> o <b>Ayuda</b>, o a otra pestaña del navegador, sin salir de la
            oficina: seguís conectado en tu lugar, y siguen la videollamada, la pantalla compartida y la sala que cerraste.
          </p>
          <p>
            Desde las otras secciones ves la llamada, la pantalla que se comparte y, en el botón <b>Oficina</b>, los mensajes sin leer.
          </p>
          <p className="muted">Te desconectás al cerrar la pestaña, al tocar Salir o si la compu se suspende.</p>
        </Section>

        <Section icon="📻" title="Radio de la cafetería">
          <p>
            En la mesada de la cafetería hay una radio: acercate y apretá <b>E</b>, o tocá el botón 📻 de abajo a la derecha.
            Hay cinco estaciones de música suave (bossa, piano de jazz, lo-fi, guitarra y piano tranquilo) y se puede apagar.
          </p>
          <p>Todos los que están en la cafetería escuchan la misma: si alguien la cambia, cambia para todos. Se oye con el sonido de <b>Ambiente</b>.</p>
        </Section>

        <Section icon="📸" title="Foto grupal">
          <p>
            En <b>Equipo → Foto grupal</b>. Todos los conectados ven la cuenta regresiva y, al final, la foto con los personajes de
            cada uno (y las mascotas). Cualquiera la puede descargar. No se guarda en ningún lado: si no la bajás, se pierde al cerrarla.
          </p>
        </Section>

        <Section icon="📝" title="Notitas en el escritorio">
          <p>
            Si alguien no está, dejale un papelito pegado en su escritorio: tocá su escritorio o su personaje y elegí
            <b> Dejar notita</b>, o parate al lado de su silla y apretá <b>E</b>. Lo ve al entrar y, si está conectado, le llega un aviso.
          </p>
          <p>
            Todos ven que hay papelitos, pero sólo la persona lee lo que dicen. Las tuyas las leés tocando tu escritorio; quedan
            pegadas hasta que las tirás. Hasta 3 notitas tuyas por persona sin leer.
          </p>
        </Section>

        <Section icon="🌙" title="Día y noche">
          <p>
            La luz cambia con la hora real de Argentina: amanece, atardece y se hace de noche según la época del año.
          </p>
          <p>
            De noche, las luces de cada ambiente se prenden cuando hay alguien y se apagan al quedar vacío. El pasillo y la
            recepción quedan siempre prendidos, y en la terraza se encienden los faroles y la guirnalda.
          </p>
        </Section>

        <Section icon="🌧️" title="Clima real">
          <p>
            Si en tu ciudad llueve, llueve en la terraza, se mojan las ventanas y se escucha la lluvia. Si nieva, nieva. Y si hay tormenta, cada
            tanto cae un rayo (a veces dos seguidos) y después se oye el trueno.
          </p>
          <p>
            Elegí tu ciudad con el botón del termómetro, abajo a la derecha; si no, es Buenos Aires. Cada uno ve el clima de la suya,
            y desde ahí mismo se puede apagar. El sonido depende de <b>Ambiente</b>, en el botón 🔊.
          </p>
        </Section>

        <Section icon="🔊" title="Sonidos">
          <ul>
            <li><b>Terraza:</b> pajaritos de día y grillos de noche, con la brisa y las hojas.</li>
            <li><b>Cafetería:</b> música suave, tazas y cucharitas.</li>
            <li><b>Sala de juegos:</b> los arcades, el pool y el metegol.</li>
            <li><b>Acciones:</b> tus pasos (cambian según el piso), la escalera, las sillas, las puertas que se cierran o liberan cerca y los aparatos.</li>
            <li><b>Avisos:</b> un toque cuando te escriben en privado, otro cuando te mencionan y un timbre cuando llega tu visita.</li>
          </ul>
          <p>
            Con el botón 🔊, abajo a la derecha, los apagás y los prendés. Pasá el mouse por encima (en el celular, tocalo)
            para cambiar el volumen y elegir qué escuchar: <b>Ambiente</b>, <b>Acciones</b> o <b>Avisos</b>.
          </p>
          <p className="muted">
            Sólo los escuchás vos. Durante una videollamada quedan sólo los avisos, más bajitos. Si vas a otra pestaña, el ambiente y los avisos siguen.
          </p>
        </Section>

        <Section icon="🧭" title="Moverse rápido">
          <p>
            <b>Ir a...</b> (arriba a la izquierda) te lleva a cualquier sector sin caminar: aparecés en el lugar libre
            más cercano. No suma pasos para los desbloqueos.
          </p>
          <p>
            <b>Equipo</b> muestra quién está conectado y qué está haciendo. Los desconectados se ven más
            transparentes y con una “z”.
          </p>
        </Section>

        <Section icon="🟢" title="Tu disponibilidad">
          <p>
            Con el botón de disponibilidad, arriba a la izquierda, avisás cómo estás: <b>Disponible</b>, <b>Ocupado</b>,{' '}
            <b>Ausente</b> o <b>Almorzando</b>. Todos lo ven sobre tu personaje, en <b>Equipo</b> y en los chats privados.
          </p>
          <p>
            Los botones de esa esquina se ocultan y se muestran con <b>▲ Ocultar</b> / <b>☰ Mostrar</b> o la tecla <K>M</K>.
          </p>
          <p>
            Es sólo un aviso: igual te pueden escribir. Lo cambiás vos a mano, y al cerrar la pestaña vuelve a Disponible.
          </p>
        </Section>

        <Section icon="🎧" title="Modo concentración">
          <p>
            Tocá <b>Concentrarme</b>, arriba a la izquierda, y elegí cuánto tiempo. Tu personaje se pone auriculares y los
            demás ven <b>“Concentrado hasta las…”</b> con la hora.
          </p>
          <ul>
            <li>Los mensajes, las menciones y los anuncios no suenan ni te muestran avisos. Al terminar ves un resumen de lo que llegó y de quién.</li>
            <li>Si te llaman, aparece un cartel chico, sin sonido. Las invitaciones a jugar se rechazan solas.</li>
            <li>Si llega tu visita, también aparece un cartel sin sonido, para que no quede esperando.</li>
            <li>Podés sumar 10 minutos o terminar antes desde el mismo botón. Elegir otra disponibilidad también lo termina.</li>
          </ul>
        </Section>

        <Section icon="🏠" title="Presencial o remoto">
          <p>
            Al entrar cada día te preguntamos desde dónde trabajás: <b>🏢 Presencial</b> o <b>🏠 Remoto</b>. Todos ven el
            ícono al lado de tu nombre, y en <b>Equipo</b> está el total de cada uno. Lo podés cambiar cuando quieras desde
            el botón de disponibilidad.
          </p>
          <p>Lo indicás vos: AUNARA no usa tu ubicación.</p>
        </Section>

        <Section icon="💬" title="Chat">
          <p>
            El botón <b>Chat</b> (abajo a la izquierda) tiene dos pestañas. En <b>General</b> escribe toda la oficina; tus
            mensajes también aparecen unos segundos en una burbuja sobre tu personaje. <b>El chat general se borra
            todos los días</b> a la medianoche.
          </p>
          <p>
            En <b>Privados</b> elegís a alguien (empleado o admin) y le escribís sólo a esa persona. También podés
            tocar 💬 al lado de su nombre en <b>Equipo</b>. Los privados no se borran. El número rojo marca lo que
            todavía no leíste.
          </p>
        </Section>

        <Section icon="😀" title="Reacciones y emojis">
          <p>
            Con el botón 😀 (al lado del chat, o la tecla <K>R</K>) o las teclas <K>1</K> a <K>8</K> lanzás una <b>reacción</b>:
            👍 ❤️ 😂 👏 🎉 😮 😢 🔥. Flota unos segundos sobre tu personaje y la ven todos.
          </p>
          <p>
            También podés elegir un <b>emoji fijo</b> (☕ 🎧 📞 🤫 🧉…) que queda al lado de tu cabeza mientras estés
            conectado, para que se sepa en qué andás. Tocalo de nuevo o usá <b>Quitar</b> para sacarlo.
          </p>
        </Section>

        <Section icon="🪑" title="Sentarse">
          <p>Caminá hasta una silla, un sillón o una reposera y quedate quieto: tu personaje se sienta y aparece una burbuja con lo que estás haciendo.</p>
          <ul className="status-list">
            {Object.values(SEAT_STATUS).map((s) => <li key={s.text}><span>{s.icon}</span> {s.text}</li>)}
          </ul>
          <p className="muted">Si te sentás con comida o bebida en la mano, te la comés / tomás solo.</p>
        </Section>

        <Section icon="🐾" title="Michi y Toby">
          <p>
            Un gato y un perro que pasean por la oficina, la terraza y la sala de juegos, y duermen la siesta en los sillones. Todos los ven en el mismo lugar.
          </p>
          <p>
            Para acariciarlos, acercate y apretá <K>E</K>, o haceles clic. Si te sentás donde duermen, se te quedan a upa.
          </p>
        </Section>

        <Section icon="☕" title="Cafetería y terraza">
          <p>Parate mirando un aparato y apretá <K>E</K>:</p>
          <ul>
            <li><b>Heladera:</b> sacás algo para comer. El tupper y la pizza se calientan en el <b>microondas</b>.</li>
            <li><b>Cafetera</b>, <b>dispenser de agua</b> y <b>máquina de snacks</b>.</li>
            <li><b>Mate:</b> se prepara en el rincón del mate y se toma con <K>E</K>. Cuando se vacía, lo volvés a cebar; después de varias cebadas queda lavado y hay que tirar la yerba en un <b>tacho</b>.</li>
            <li><b>Tachos de basura:</b> tiran lo que tengas en la mano.</li>
            <li><b>Parrilla</b> (en la terraza): ¡choripán!</li>
          </ul>
        </Section>

        <Section icon="🕹️" title="Sala de juegos">
          <p>
            Se llega por la escalera al principio del pasillo (a la izquierda) o con <b>Ir a...</b>. Parate frente a un arcade y
            apretá <K>E</K>:
          </p>
          <ul>
            <li><b>Verde:</b> Viborita. <b>Rojo:</b> Ladrillos. <b>Azul:</b> Naves.</li>
            <li>Se juega con las flechas (o <K>W</K><K>A</K><K>S</K><K>D</K>) y <K>Espacio</K>. <K>P</K> pausa y <K>Esc</K> cierra.</li>
            <li>Tu récord queda guardado en este navegador; los demás no lo ven.</li>
          </ul>
          <p>
            <b>De a dos:</b> al pool, al metegol y al 4 en línea se juega contra alguien que esté conectado. Acercate a la mesa, apretá <K>E</K> y
            elegí a quién invitar; o tocá a la persona y elegí <b>🎮 Jugar</b>, estés donde estés. Si acepta, los dos aparecen en la mesa.
          </p>
          <ul>
            <li><b>Pool:</b> apuntá, apretá y tirá para atrás para la fuerza, y soltá (o con las flechas y <K>Espacio</K>). Metés las siete tuyas (lisas o rayadas) y al final la 8.</li>
            <li><b>Metegol:</b> mové tus jugadores con el mouse o las flechas y pateá con clic o <K>Espacio</K>. Gana quien llega a 5.</li>
            <li><b>4 en línea:</b> elegí una columna y juntá cuatro fichas seguidas.</li>
          </ul>
          <p>También hay una consola con sillones y mesas para sentarse a charlar.</p>
        </Section>

        <Section icon="🏢" title="La oficina">
          <ul>
            <li><b>Recepción:</b> ahí entrás. Lucía, la recepcionista, te saluda cuando llegás.</li>
            <li><b>Espacios de trabajo A y B</b>, <b>Sala de reuniones</b> (22 lugares), <b>Gerencia</b>, <b>oficinas</b> y <b>Sala chica</b>.</li>
            <li><b>Terraza:</b> subí por la escalera al final del pasillo (a la derecha). La escalera de la terraza te baja.</li>
            <li>Las plantas se pueden atravesar.</li>
          </ul>
        </Section>

        <Section icon="🔒" title="Salas con puerta">
          <p>
            En la <b>Oficina 1, 2, 4</b> y la <b>Sala chica</b>, si estás adentro aparece arriba a la derecha el botón
            <b> Cerrar puerta</b>. La puerta muestra “OCUPADO” y nadie entra ni sale.
          </p>
          <p>
            Para salir, tocá <b>Liberar</b>. Puede liberarla cualquiera que esté adentro. Si cerrás sesión con
            el botón <b>Salir</b>, la sala que cerraste se libera sola.
          </p>
        </Section>

        <Section icon="🔔" title="Avisos del navegador">
          <p>
            Si los activás, te llega una notificación cuando <b>te llaman</b>, <b>te escriben en privado</b> o{' '}
            <b>te mencionan</b>, o cuando hay un <b>anuncio nuevo</b>, y no estás mirando AUNARA. Al tocarla volvés acá.
          </p>
          <p>
            Para mencionar, escribí <K>@</K> en el chat general y elegí el nombre; <b>@todos</b> les avisa a todos los conectados.
            Los avisos se prenden y apagan desde el botón de disponibilidad.
          </p>
          <p className="muted">
            Hay que dejar AUNARA abierta en el navegador (puede estar de fondo). Mientras compartís pantalla, el aviso no
            muestra el texto ni quién te escribió en privado.
          </p>
        </Section>

        <Section icon="📹" title="Videollamadas">
          <p>
            Tocá el personaje de alguien conectado y elegí <b>Videollamada</b> (también está 📹 al lado de su nombre en{' '}
            <b>Equipo</b>). Le suena durante 30 segundos y puede atender o rechazar. No hace falta estar en la misma sala.
          </p>
          <p>
            Es entre dos personas. Podés silenciarte, apagar la cámara o agrandar la ventana; si no tenés cámara, va sólo con
            audio. Mientras hablás aparece un 📞 al lado de tu cabeza. Si vas a otra sección, como <b>Ayuda</b>, la llamada sigue.
          </p>
          <p className="muted">La primera vez el navegador te pide permiso para usar la cámara y el micrófono.</p>
        </Section>

        <Section icon="🎥" title="Reuniones en una sala">
          <p>
            Si un admin le puso un enlace a la sala, al entrar el panel de arriba a la derecha muestra <b>Entrar al Meet</b>
            (o al <b>Teams</b>, o al <b>Zoom</b>). Abre la reunión en otra pestaña, y tu personaje se queda en la sala.
          </p>
          <p>Sirve para reuniones de varios: las videollamadas de AUNARA son de a dos.</p>
        </Section>

        <Section icon="🖥️" title="Compartir pantalla">
          <p>
            En las <b>oficinas</b>, la <b>Sala chica</b>, la <b>Sala de reuniones</b> y <b>Gerencia</b>, el panel de arriba
            a la derecha tiene <b>Compartir pantalla</b>. Elegís qué mostrar (una ventana, una pestaña o toda la pantalla)
            y la ven <b>sólo los que están adentro de esa sala</b>: les aparece sola al entrar y se les corta al salir.
          </p>
          <p>
            Quien comparte tiene un 🖥️ al lado de la cabeza. Se puede agrandar, ver en pantalla completa o minimizar.
            Si salís de la sala, dejás de compartir. Hay una sola pantalla compartida por sala a la vez.
          </p>
          <p className="muted">Funciona en la compu (Chrome, Edge, Firefox). En el celular se puede mirar pero no compartir.</p>
        </Section>

        <Section icon="★" title="Tu personaje">
          <p>
            En <b>Mi personaje</b> elegís pelo, piel, ropa y accesorios. Algunas prendas se desbloquean
            caminando, tomando café, entrando varios días o visitando lugares de la oficina. Cuando
            desbloqueás algo te aparece un aviso arriba.
          </p>
        </Section>

        <Section icon="📝" title="Parte del día">
          <p>
            En <b>Parte</b> (arriba a la izquierda) escribís en una línea en qué estás trabajando hoy. Todos lo ven ahí mismo y
            al tocar tu personaje, aunque ya no estés conectado. Lo podés cambiar cuando quieras durante el día.
          </p>
          <p>Cada día arranca vacío; de quien todavía no escribió se ve el último, con el día. Se guardan 30 días.</p>
        </Section>

        <Section icon="📌" title="Cartelera">
          <p>
            En la <b>recepción</b> hay una cartelera con los anuncios, los próximos cumpleaños y quiénes entraron hace poco.
            Tocala, acercate y apretá <kbd>E</kbd>, o usá el botón <b>Cartelera</b>. El número rojo son las novedades que no viste.
          </p>
          <p>
            Ahí mismo podés cargar tu cumpleaños, si querés: sólo el día y el mes. Ese día, tu escritorio aparece con globos y una torta.
          </p>
        </Section>

        <Section icon="🤝" title="Visitas">
          <p>
            En <b>Equipo → Invitar a una visita</b> creás un link temporal para alguien de afuera. Entra sin usuario y sólo a la{' '}
            <b>recepción</b> y a la sala que elijas. Te avisamos cuando llega.
          </p>
          <ul>
            <li>La visita ve únicamente a quienes estén en esos dos lugares. No ve el chat, el equipo ni la cartelera.</li>
            <li>Puede hacer videollamadas (de a dos) y ver la pantalla que compartas en la sala.</li>
            <li>Si la puerta de la sala está cerrada, no puede entrar.</li>
            <li><b>Terminar visita</b> la saca en el momento y el link deja de servir. Puede hacerlo quien la invitó o un admin.</li>
          </ul>
        </Section>

        <Section icon="🪴" title="Tu escritorio">
          <p>
            Cada uno tiene un escritorio propio. En <b>Mi escritorio</b> lo decorás con dos objetos (hay 33) y una de las 20 alfombrillas; algunos
            se desbloquean igual que la ropa. En tu silla sólo te sentás vos, aunque no estés conectado. También te podés mudar a otro libre de los espacios de trabajo.
          </p>
          <p>
            <b>Ir a... → Mi escritorio</b> te deja sentado en tu silla. El tuyo tiene una chapita dorada; pasá el mouse por
            cualquiera (o tocalo) para ver de quién es.
          </p>
        </Section>

        <Section icon="🔑" title="Tu contraseña">
          <p>
            Tocá <b>tu nombre</b>, arriba a la derecha, para cambiarla. Te pide la actual y la nueva dos veces (al menos 8 caracteres).
            Si dejás marcado <b>Cerrar la sesión en los otros navegadores</b>, se sale de AUNARA en las otras computadoras o celulares donde estabas.
          </p>
          {backend.login.providers.map((p) => (
            <p key={p.id}>Si entrás con <b>{p.name}</b>, no necesitás contraseña: usás la de tu cuenta de {p.name}.</p>
          ))}
        </Section>

        {isAdmin && (
          <Section icon="👔" title="Para admins">
            <ul>
              <li>En <b>Empleados</b> creás empleados nuevos (con su email y contraseña) y los eliminás.</li>
              <li>Si alguien se olvida la contraseña, en <b>Empleados → 🔑 Contraseña</b> le ponés una nueva y se la pasás. Después la puede cambiar por una suya.</li>
              <li>En <b>Empleados → Ambiente</b> elegís la decoración de toda la oficina: Neutral, Verano, Otoño, Invierno, Primavera, Navidad, Mundial o Aniversario. Queda hasta que elijas otra.</li>
              <li>En <b>Empleados → Mascotas</b> activás o desactivás al gato y al perro para toda la oficina.</li>
              <li>En <b>Empleados → Reuniones en las salas</b> pegás el enlace de Meet, Teams o Zoom de cada sala. Las visitas no lo ven.</li>
              <li>En <b>Empleados → Microsoft Teams</b> mostrás el botón <b>Abrir en Teams</b> en la tarjeta de cada persona y conectás un canal para que reciba los anuncios y los cumpleaños.</li>
              <li>En <b>Mi escritorio</b> asignás el escritorio de cada persona, incluidos los de Gerencia y las oficinas.</li>
              <li>En la <b>Cartelera</b> publicás anuncios: los podés fijar arriba, ponerles fecha de vencimiento, editarlos y borrarlos.</li>
              <li>En <b>Ir a...</b> las salas ocupadas te muestran <b>Liberar</b>, para abrirlas desde afuera.</li>
            </ul>
          </Section>
        )}
      </div>
    </main>
  );
}

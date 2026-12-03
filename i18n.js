// Your Virtual Manager: idiomas del panel y del perfil público.
// El texto original está en español. Este archivo traduce lo que aparece en pantalla (también lo que cambia
// después, como avisos, conteos y errores) al inglés o al portugués. Para sumar un texto nuevo: agrégalo a D
// (texto fijo) o a P (texto con números o nombres). Lo que escribe el DJ y los datos de los lugares no se tocan.
(() => {
  // 'español': ['English', 'Português']
  const D = {
    // cabecera, acceso
    'Buscar': ['Search', 'Buscar'], 'Mensajes': ['Messages', 'Mensagens'], 'Perfil': ['Profile', 'Perfil'],
    'Secciones del panel': ['Panel sections', 'Seções do painel'],
    'Ver mi perfil público': ['View my public profile', 'Ver meu perfil público'], 'Editar mi perfil': ['Edit my profile', 'Editar meu perfil'], 'Salir': ['Log out', 'Sair'],
    'Tu mánager de booking, con tu nombre': ['Your booking manager, under your name', 'Seu manager de booking, com o seu nome'],
    'Entra a tu cuenta para ver los clubs de tu zona, tus mensajes y tu perfil de DJ. Cada DJ tiene su propio panel, y la app aprende de las respuestas que tú recibes.':
      ['Log in to see the clubs near you, your messages and your DJ profile. Every DJ has their own panel, and the app learns from the replies you get.',
       'Entre na sua conta para ver os clubes da sua região, suas mensagens e seu perfil de DJ. Cada DJ tem seu próprio painel, e o app aprende com as respostas que você recebe.'],
    'Perfil con foto y redes, listo para mandar a los clubs': ['A profile with photo and socials, ready to send to clubs', 'Perfil com foto e redes, pronto para mandar aos clubes'],
    'Lugares de tu rango ordenados por tu música': ['Venues in your range, ranked by your music', 'Lugares no seu raio, ordenados pela sua música'],
    'Nada se envía sin tu aprobación': ['Nothing is sent without your approval', 'Nada é enviado sem a sua aprovação'],
    'Entrar o crear cuenta': ['Log in or sign up', 'Entrar ou criar conta'], 'Entrar': ['Log in', 'Entrar'], 'Crear cuenta': ['Sign up', 'Criar conta'],
    'Correo': ['Email', 'E-mail'], 'Contraseña': ['Password', 'Senha'], 'Ver': ['Show', 'Ver'], 'Ocultar': ['Hide', 'Ocultar'],
    'Olvidé mi contraseña': ['Forgot my password', 'Esqueci minha senha'], 'Crear mi cuenta': ['Create my account', 'Criar minha conta'],
    'Nombre artístico': ['Artist name', 'Nome artístico'], 'Ciudad': ['City', 'Cidade'], 'Ciudad, país': ['City, country', 'Cidade, país'], 'Géneros': ['Genres', 'Gêneros'],
    'Techno melódico, house': ['Melodic techno, house', 'Techno melódico, house'], 'Mínimo 8 caracteres.': ['At least 8 characters.', 'Mínimo de 8 caracteres.'],
    'Cambiar tu contraseña': ['Reset your password', 'Trocar sua senha'],
    'Escribe el correo de tu cuenta. Te mandamos un enlace para elegir una contraseña nueva; sirve una vez y vence en una hora.':
      ['Enter your account email. We’ll send you a link to choose a new password; it works once and expires in an hour.',
       'Escreva o e-mail da sua conta. Enviamos um link para escolher uma senha nova; ele funciona uma vez e vence em uma hora.'],
    'Enviarme el enlace': ['Send me the link', 'Enviar o link'], 'Volver a entrar': ['Back to log in', 'Voltar para entrar'],
    'Elige tu contraseña nueva': ['Choose your new password', 'Escolha sua senha nova'], 'Contraseña nueva': ['New password', 'Senha nova'],
    'Mínimo 8 caracteres. Se cerrará la sesión en tus otros aparatos.': ['At least 8 characters. You’ll be logged out on your other devices.', 'Mínimo de 8 caracteres. A sessão será encerrada nos seus outros aparelhos.'],
    'Guardar y entrar': ['Save and log in', 'Salvar e entrar'], 'Pedir otro enlace': ['Request a new link', 'Pedir outro link'],
    'Completa todos los campos.': ['Fill in every field.', 'Preencha todos os campos.'],
    'Escribe el correo de tu cuenta.': ['Enter your account email.', 'Escreva o e-mail da sua conta.'],
    'El envío de correos no está configurado en esta app: el enlace quedó en la ventana del servidor.': ['Email sending isn’t set up in this app: the link was printed in the server window.', 'O envio de e-mails não está configurado neste app: o link ficou na janela do servidor.'],
    // buscar
    'Rango desde': ['Range from', 'Raio a partir de'], 'Ver lugares en este rango': ['See venues in this range', 'Ver lugares neste raio'],
    'Tu base de lugares': ['Your venue database', 'Sua base de lugares'], 'Pausar': ['Pause', 'Pausar'], 'Reanudar': ['Resume', 'Retomar'],
    'lugares': ['venues', 'lugares'], 'con contacto': ['with contact', 'com contato'], 'con correo': ['with email', 'com e-mail'],
    'Lo que va encontrando y aprendiendo': ['What it’s finding and learning', 'O que está encontrando e aprendendo'], 'Todavía nada.': ['Nothing yet.', 'Nada ainda.'],
    'Búsquedas que mejor rinden': ['Best-performing searches', 'Buscas que mais rendem'],
    'En pausa. No busca nada nuevo.': ['Paused. Not searching for anything new.', 'Em pausa. Não busca nada novo.'], 'En pausa': ['Paused', 'Em pausa'],
    'Preparando…': ['Getting ready…', 'Preparando…'], 'Al día. Vuelvo a revisar en unos minutos.': ['Up to date. Checking again in a few minutes.', 'Em dia. Volto a verificar em alguns minutos.'],
    'Mostrar': ['Show', 'Mostrar'], 'Discotecas': ['Nightclubs', 'Casas noturnas'], 'Bares': ['Bars', 'Bares'], 'Salas y eventos': ['Venues and events', 'Salões e eventos'],
    'Eventos (web)': ['Events (web)', 'Eventos (web)'], 'Colectivos, agencias y mánagers': ['Collectives, agencies and managers', 'Coletivos, agências e managers'],
    'Solo con contacto': ['Only with contact', 'Só com contato'], 'Con IA, en la web:': ['With AI, on the web:', 'Com IA, na web:'],
    'Buscar eventos próximos': ['Find upcoming events', 'Buscar próximos eventos'], 'Buscar agencias y mánagers': ['Find agencies and managers', 'Buscar agências e managers'],
    'Necesita la clave de Anthropic en .env': ['Needs the Anthropic key in .env', 'Precisa da chave da Anthropic no .env'],
    'Mapa con tu rango y los lugares encontrados': ['Map with your range and the venues found', 'Mapa com seu raio e os lugares encontrados'],
    'Salas': ['Venues', 'Salões'], 'Eventos': ['Events', 'Eventos'], 'Colectivos y agencias': ['Collectives and agencies', 'Coletivos e agências'],
    'Ordenar': ['Sort', 'Ordenar'], 'Mejores para ti': ['Best for you', 'Melhores para você'], 'Más cerca': ['Closest', 'Mais perto'], 'Con correo primero': ['With email first', 'Com e-mail primeiro'],
    'Filtrar por nombre, zona o música': ['Filter by name, area or music', 'Filtrar por nome, região ou música'],
    'Elige el rango y pulsa buscar.': ['Pick a range and press search.', 'Escolha o raio e clique em buscar.'],
    'Tu base todavía está vacía en este rango. El buscador ya está trabajando: los lugares aparecen aquí solos.': ['Your database is still empty in this range. The search is already working: venues will show up here on their own.', 'Sua base ainda está vazia neste raio. A busca já está trabalhando: os lugares aparecem aqui sozinhos.'],
    'Todavía ninguno tiene correo. El buscador está leyendo sus webs; mientras, escríbeles por WhatsApp o Instagram.': ['None has an email yet. The search is reading their websites; meanwhile, message them on WhatsApp or Instagram.', 'Nenhum tem e-mail ainda. A busca está lendo os sites; enquanto isso, escreva pelo WhatsApp ou Instagram.'],
    'Marca varios lugares para mandarles el mismo mensaje.': ['Tick several venues to send them the same message.', 'Marque vários lugares para mandar a mesma mensagem.'],
    'Escribir correo': ['Write email', 'Escrever e-mail'], 'Mensaje de WhatsApp': ['WhatsApp message', 'Mensagem de WhatsApp'], 'Mensaje de Instagram': ['Instagram message', 'Mensagem de Instagram'],
    'Buscar su contacto': ['Find their contact', 'Buscar o contato'], 'Descartar': ['Dismiss', 'Descartar'], 'Elegir': ['Select', 'Escolher'],
    'Sin contacto público': ['No public contact', 'Sem contato público'], 'Leyendo su web…': ['Reading their website…', 'Lendo o site…'],
    'Web': ['Website', 'Site'], 'Mapa': ['Map', 'Mapa'], 'Fuente': ['Source', 'Fonte'],
    'Quitar selección': ['Clear selection', 'Limpar seleção'], 'Escribirle': ['Write to them', 'Escrever'], 'Escribir a todos': ['Write to all', 'Escrever a todos'],
    'Buscando en la web. Puede tardar un minuto…': ['Searching the web. This can take a minute…', 'Buscando na web. Pode levar um minuto…'],
    'Contacto actualizado.': ['Contact updated.', 'Contato atualizado.'],
    'Borrador escrito con IA. Revísalo antes de enviar.': ['Draft written with AI. Review it before sending.', 'Rascunho escrito com IA. Revise antes de enviar.'],
    'Borrador listo. Revísalo antes de enviar.': ['Draft ready. Review it before sending.', 'Rascunho pronto. Revise antes de enviar.'],
    // tipos, estados, razones
    'Discoteca': ['Nightclub', 'Casa noturna'], 'Bar': ['Bar', 'Bar'], 'Sala de eventos': ['Event venue', 'Salão de eventos'], 'Evento': ['Event', 'Evento'],
    'Agencia': ['Agency', 'Agência'], 'Mánager': ['Manager', 'Manager'], 'Colectivo / promotora': ['Collective / promoter', 'Coletivo / produtora'],
    'Nuevo': ['New', 'Novo'], 'Enviado': ['Sent', 'Enviado'], 'Respondió': ['Replied', 'Respondeu'], 'Fecha confirmada': ['Date confirmed', 'Data confirmada'],
    'No interesa': ['Not interested', 'Sem interesse'], 'Descartado': ['Dismissed', 'Descartado'], 'Borrador': ['Draft', 'Rascunho'], 'En cola': ['Queued', 'Na fila'],
    'correo en su web': ['email on their website', 'e-mail no site'], 'tiene correo': ['has email', 'tem e-mail'], 'tiene WhatsApp o teléfono': ['has WhatsApp or phone', 'tem WhatsApp ou telefone'],
    'tiene Instagram': ['has Instagram', 'tem Instagram'], 'cerrado según Google': ['closed according to Google', 'fechado segundo o Google'],
    'parecido a lugares que te respondieron': ['similar to venues that replied', 'parecido com lugares que responderam'],
    'parecido a lugares que no respondieron': ['similar to venues that didn’t reply', 'parecido com lugares que não responderam'],
    'melódico': ['melodic', 'melódico'], 'salsa y tropical': ['salsa and tropical', 'salsa e tropical'], 'música popular': ['regional music', 'música popular'], 'jazz y soul': ['jazz and soul', 'jazz e soul'],
    // lote
    'Mismo mensaje para varios lugares': ['Same message to several venues', 'Mesma mensagem para vários lugares'], 'Cerrar': ['Close', 'Fechar'],
    'Asunto': ['Subject', 'Assunto'], 'Asunto:': ['Subject:', 'Assunto:'], 'Mensaje': ['Message', 'Mensagem'], 'Escribe': ['Write', 'Escreva'],
    'donde va el nombre de cada club y': ['where each club’s name goes and', 'onde vai o nome de cada clube e'],
    'para su barrio o ciudad. Cada uno recibe su propio correo; nadie ve a quién más le escribiste.': ['for its neighborhood or city. Each one gets its own email; nobody sees who else you wrote to.', 'para o bairro ou cidade. Cada um recebe seu próprio e-mail; ninguém vê para quem mais você escreveu.'],
    'Vista previa': ['Preview', 'Pré-visualização'], 'Enviar': ['Send', 'Enviar'], 'Guardar como borradores': ['Save as drafts', 'Salvar como rascunhos'],
    'Idioma del mensaje': ['Message language', 'Idioma da mensagem'],
    'Conecta tu correo para enviar': ['Connect your email to send', 'Conecte seu e-mail para enviar'],
    'Sale desde tu correo': ['Sent from your email', 'Sai do seu e-mail'], '. Los clubs te responden ahí.': ['. Clubs reply to you there.', '. Os clubes respondem para você lá.'],
    'Todavía no conectaste tu correo. Puedes guardar los borradores ahora y enviarlos cuando lo conectes en': ['You haven’t connected your email yet. You can save the drafts now and send them once you connect it in', 'Você ainda não conectou seu e-mail. Pode salvar os rascunhos agora e enviá-los quando conectar em'],
    'Salen de a uno, con una pausa entre cada correo, para que tu cuenta no quede marcada como spam. Puedes cerrar esta ventana: el envío sigue.': ['They go out one at a time, with a pause between emails, so your account isn’t flagged as spam. You can close this window: sending continues.', 'Saem um por vez, com uma pausa entre cada e-mail, para que sua conta não seja marcada como spam. Pode fechar esta janela: o envio continua.'],
    'Detener envío': ['Stop sending', 'Parar envio'], 'Ver en Mensajes': ['See in Messages', 'Ver em Mensagens'], 'No se enviaron:': ['Not sent:', 'Não enviados:'],
    'Escribe el asunto y el mensaje.': ['Write the subject and the message.', 'Escreva o assunto e a mensagem.'],
    'No había ningún correo nuevo para enviar.': ['There were no new emails to send.', 'Não havia nenhum e-mail novo para enviar.'],
    'Envío detenido. Lo que faltaba quedó como borrador.': ['Sending stopped. What was left is saved as drafts.', 'Envio parado. O que faltava ficou como rascunho.'],
    'preparando…': ['getting ready…', 'preparando…'],
    // mensajes
    'Todavía no hay mensajes.': ['No messages yet.', 'Ainda não há mensagens.'],
    'Elige un lugar en': ['Pick a venue in', 'Escolha um lugar em'], 'y pulsa “Escribir”. El borrador aparece aquí para que lo revises.': ['and press “Write”. The draft shows up here for you to review.', 'e clique em “Escrever”. O rascunho aparece aqui para você revisar.'],
    'Para (correo)': ['To (email)', 'Para (e-mail)'], 'Para (número de WhatsApp)': ['To (WhatsApp number)', 'Para (número de WhatsApp)'], 'Para (perfil de Instagram)': ['To (Instagram profile)', 'Para (perfil do Instagram)'],
    'Aprobar y enviar': ['Approve and send', 'Aprovar e enviar'], 'Abrir en mi correo': ['Open in my email', 'Abrir no meu e-mail'], 'Abrir WhatsApp': ['Open WhatsApp', 'Abrir WhatsApp'],
    'Copiar y abrir Instagram': ['Copy and open Instagram', 'Copiar e abrir Instagram'], 'Ya lo envié': ['I sent it', 'Já enviei'],
    'Conectar mi correo para enviar directo': ['Connect my email to send directly', 'Conectar meu e-mail para enviar direto'],
    'Guardar cambios': ['Save changes', 'Salvar alterações'], 'Escribir otra versión': ['Write another version', 'Escrever outra versão'], 'Borrar': ['Delete', 'Apagar'],
    '¿Qué pasó?': ['What happened?', 'O que aconteceu?'], 'En la cola de envío: sale en unos segundos desde tu correo.': ['In the sending queue: it goes out from your email in a few seconds.', 'Na fila de envio: sai em alguns segundos do seu e-mail.'],
    'Cambios guardados.': ['Changes saved.', 'Alterações salvas.'], 'Estado guardado.': ['Status saved.', 'Status salvo.'], 'Correo enviado.': ['Email sent.', 'E-mail enviado.'],
    'Marcado como enviado.': ['Marked as sent.', 'Marcado como enviado.'], 'Mensaje copiado. Pégalo en el chat de Instagram.': ['Message copied. Paste it in the Instagram chat.', 'Mensagem copiada. Cole no chat do Instagram.'],
    'Cuando lo envíes, pulsa “Ya lo envié” para llevar la cuenta.': ['Once you send it, press “I sent it” to keep track.', 'Quando enviar, clique em “Já enviei” para registrar.'],
    'Escribe el correo del destinatario.': ['Enter the recipient’s email.', 'Escreva o e-mail do destinatário.'],
    'Reescribir en': ['Rewrite in', 'Reescrever em'],
    '¿Cambiar el texto por la plantilla en este idioma? Se pierden tus cambios.': ['Replace the text with the template in this language? Your edits will be lost.', 'Trocar o texto pelo modelo neste idioma? Suas alterações serão perdidas.'],
    'Mensaje para varios lugares.': ['Message to several venues.', 'Mensagem para vários lugares.'],
    // perfil
    'Así se ve tu perfil': ['How your profile looks', 'Assim fica seu perfil'], 'Subir foto': ['Upload photo', 'Enviar foto'], 'Cambiar foto': ['Change photo', 'Trocar foto'], 'Subiendo…': ['Uploading…', 'Enviando…'],
    'Tu nombre artístico': ['Your artist name', 'Seu nome artístico'],
    'Es la página que ven los clubs. Con la app publicada, cada propuesta lleva este enlace.': ['This is the page clubs see. Once the app is live, every pitch includes this link.', 'É a página que os clubes veem. Com o app publicado, cada proposta leva este link.'],
    'Tu perfil de DJ': ['Your DJ profile', 'Seu perfil de DJ'],
    'El asistente usa estos datos para buscar y para escribir cada propuesta. Lo que no sepas, déjalo en blanco.': ['The assistant uses this to search and to write every pitch. Leave blank whatever you don’t know.', 'O assistente usa estes dados para buscar e escrever cada proposta. O que não souber, deixe em branco.'],
    'Lo básico': ['The basics', 'O básico'], 'BPM': ['BPM', 'BPM'], 'Rango de búsqueda (km)': ['Search range (km)', 'Raio de busca (km)'], 'Correo de booking': ['Booking email', 'E-mail de booking'],
    'Mostrar mi correo de booking en mi perfil público': ['Show my booking email on my public profile', 'Mostrar meu e-mail de booking no perfil público'],
    'Idioma de la app': ['App language', 'Idioma do app'],
    'Tus redes': ['Your socials', 'Suas redes'], 'Pega el enlace de tu perfil o escribe tu usuario con @.': ['Paste your profile link or type your @username.', 'Cole o link do seu perfil ou escreva seu usuário com @.'],
    'Tu web': ['Your website', 'Seu site'], 'Enlace de artista o playlist': ['Artist or playlist link', 'Link de artista ou playlist'], 'Enlace de artista': ['Artist link', 'Link de artista'], 'Enlace de tu página': ['Link to your page', 'Link da sua página'],
    'Material de booking': ['Booking material', 'Material de booking'], 'Enlace a tu mix': ['Link to your mix', 'Link do seu mix'], 'El set que quieres que escuchen': ['The set you want them to hear', 'O set que você quer que ouçam'],
    'Press kit': ['Press kit', 'Press kit'], 'Enlace al PDF o carpeta': ['Link to the PDF or folder', 'Link do PDF ou pasta'], 'Fechas libres': ['Available dates', 'Datas livres'],
    'Sábado 14 y viernes 20 de diciembre': ['Saturday Dec 14 and Friday Dec 20', 'Sábado 14 e sexta 20 de dezembro'], 'Caché': ['Fee', 'Cachê'],
    'Privado: no sale en tu perfil público': ['Private: not shown on your public profile', 'Privado: não aparece no perfil público'],
    'Sobre ti': ['About you', 'Sobre você'], 'Bio corta': ['Short bio', 'Bio curta'], 'Dos o tres frases sobre tu música y dónde has tocado': ['Two or three sentences about your music and where you’ve played', 'Duas ou três frases sobre sua música e onde já tocou'],
    'Notas para el asistente': ['Notes for the assistant', 'Notas para o assistente'], 'Privado. Ej.: no menciones el caché; prefiero clubes pequeños': ['Private. E.g. don’t mention my fee; I prefer small clubs', 'Privado. Ex.: não mencione o cachê; prefiro clubes pequenos'],
    'Guardar perfil': ['Save profile', 'Salvar perfil'], 'Perfil guardado.': ['Profile saved.', 'Perfil salvo.'], 'Foto actualizada.': ['Photo updated.', 'Foto atualizada.'],
    'Escribe tu nombre artístico y tu ciudad.': ['Enter your artist name and city.', 'Escreva seu nome artístico e sua cidade.'],
    'Empieza creando tu perfil de DJ.': ['Start by creating your DJ profile.', 'Comece criando seu perfil de DJ.'],
    'Cambiar contraseña': ['Change password', 'Trocar senha'], 'Contraseña actual': ['Current password', 'Senha atual'], 'Nueva contraseña': ['New password', 'Nova senha'],
    'Contraseña cambiada.': ['Password changed.', 'Senha alterada.'],
    'La contraseña debe tener al menos 8 caracteres.': ['Your password must have at least 8 characters.', 'A senha precisa ter pelo menos 8 caracteres.'],
    'La nueva contraseña debe tener al menos 8 caracteres.': ['The new password must have at least 8 characters.', 'A nova senha precisa ter pelo menos 8 caracteres.'],
    'La foto debe ser JPG, PNG o WebP.': ['The photo must be JPG, PNG or WebP.', 'A foto precisa ser JPG, PNG ou WebP.'],
    'La foto pesa más de 5 MB. Usa una más liviana.': ['The photo is over 5 MB. Use a lighter one.', 'A foto tem mais de 5 MB. Use uma mais leve.'],
    'No se pudo subir la foto.': ['The photo couldn’t be uploaded.', 'Não foi possível enviar a foto.'],
    // correo propio
    'Tu correo para enviar': ['Your sending email', 'Seu e-mail para enviar'], 'Sin conectar': ['Not connected', 'Não conectado'], 'Conectado': ['Connected', 'Conectado'],
    'Las propuestas salen desde tu propio correo, así los clubs te responden directo a ti. Se usa una': ['Pitches go out from your own email, so clubs reply straight to you. It uses an', 'As propostas saem do seu próprio e-mail, assim os clubes respondem direto para você. Usa-se uma'],
    'contraseña de aplicación': ['app password', 'senha de app'],
    ': la creas en tu proveedor en un minuto y no es la contraseña normal de tu correo. Queda guardada cifrada y puedes desconectarla cuando quieras.': [': you create it with your provider in a minute, and it isn’t your normal email password. It’s stored encrypted and you can disconnect it anytime.', ': você cria no seu provedor em um minuto e não é a senha normal do seu e-mail. Fica salva criptografada e você pode desconectar quando quiser.'],
    'Proveedor': ['Provider', 'Provedor'], 'Tu correo': ['Your email', 'Seu e-mail'], 'Contraseña de aplicación': ['App password', 'Senha de app'],
    'Servidor SMTP': ['SMTP server', 'Servidor SMTP'], 'Puerto': ['Port', 'Porta'], 'Conectar mi correo': ['Connect my email', 'Conectar meu e-mail'],
    'Enviarme una prueba': ['Send me a test', 'Enviar um teste para mim'], 'Desconectar': ['Disconnect', 'Desconectar'], 'Otro (SMTP)': ['Other (SMTP)', 'Outro (SMTP)'],
    'Guardada. Escribe otra solo si la cambiaste.': ['Saved. Only type a new one if you changed it.', 'Salva. Escreva outra só se você trocou.'],
    'Probando la conexión con tu correo…': ['Testing the connection to your email…', 'Testando a conexão com seu e-mail…'],
    'Correo conectado. Ya puedes enviar desde la app.': ['Email connected. You can now send from the app.', 'E-mail conectado. Já pode enviar pelo app.'],
    'Correo desconectado.': ['Email disconnected.', 'E-mail desconectado.'],
    'En Google: activa la verificación en dos pasos y crea la clave en': ['In Google: turn on 2-step verification and create the password in', 'No Google: ative a verificação em duas etapas e crie a senha em'],
    'Contraseñas de aplicaciones': ['App passwords', 'Senhas de app'], '. Son 16 letras.': ['. It’s 16 letters.', '. São 16 letras.'],
    'Créala en la seguridad de tu cuenta de': ['Create it in the security settings of your', 'Crie nas configurações de segurança da sua conta'], 'abrir': ['open', 'abrir'],
    'Usa los datos SMTP que te da tu proveedor o tu hosting.': ['Use the SMTP details from your provider or hosting.', 'Use os dados SMTP que seu provedor ou hospedagem fornece.'],
    // cabecera: modos
    'IA activa': ['AI on', 'IA ativa'], 'Sin IA: plantillas': ['No AI: templates', 'Sem IA: modelos'], 'Correo conectado': ['Email connected', 'E-mail conectado'], 'Correo sin conectar': ['Email not connected', 'E-mail não conectado'],
    'Borradores y búsqueda web con Claude': ['Drafts and web search with Claude', 'Rascunhos e busca na web com Claude'],
    'Pon ANTHROPIC_API_KEY en .env para activar la IA': ['Set ANTHROPIC_API_KEY in .env to turn on AI', 'Coloque ANTHROPIC_API_KEY no .env para ativar a IA'],
    'Las propuestas salen desde tu propio correo': ['Pitches go out from your own email', 'As propostas saem do seu próprio e-mail'],
    'Conéctalo en Perfil para enviar directo': ['Connect it in Profile to send directly', 'Conecte em Perfil para enviar direto'],
    // errores del servidor
    'Entra a tu cuenta para seguir.': ['Log in to continue.', 'Entre na sua conta para continuar.'],
    'Correo o contraseña incorrectos.': ['Wrong email or password.', 'E-mail ou senha incorretos.'],
    'Demasiados intentos. Espera 15 minutos y vuelve a probar.': ['Too many attempts. Wait 15 minutes and try again.', 'Tentativas demais. Espere 15 minutos e tente de novo.'],
    'Ya hay una cuenta con ese correo. Entra con tu contraseña.': ['There’s already an account with that email. Log in with your password.', 'Já existe uma conta com esse e-mail. Entre com sua senha.'],
    'Escribe un correo válido.': ['Enter a valid email.', 'Escreva um e-mail válido.'], 'Escribe tu nombre artístico.': ['Enter your artist name.', 'Escreva seu nome artístico.'], 'Escribe tu ciudad.': ['Enter your city.', 'Escreva sua cidade.'],
    'Este enlace ya se usó o venció. Pide uno nuevo.': ['This link was already used or has expired. Request a new one.', 'Este link já foi usado ou venceu. Peça um novo.'],
    'La contraseña actual no es correcta.': ['The current password is wrong.', 'A senha atual não está correta.'],
    'Completa tu ciudad en el perfil': ['Add your city to your profile', 'Complete sua cidade no perfil'], 'Ese lugar ya no está en la base': ['That venue is no longer in the database', 'Esse lugar não está mais na base'],
    'Ese mensaje no existe': ['That message doesn’t exist', 'Essa mensagem não existe'], 'Ese mensaje ya se envió': ['That message was already sent', 'Essa mensagem já foi enviada'],
    'Falta tu aprobación': ['Your approval is missing', 'Falta sua aprovação'], 'Elige al menos un lugar.': ['Pick at least one venue.', 'Escolha pelo menos um lugar.'], 'Elige una foto.': ['Choose a photo.', 'Escolha uma foto.'],
    'Conecta tu correo en Perfil para enviar desde tu cuenta.': ['Connect your email in Profile to send from your account.', 'Conecte seu e-mail em Perfil para enviar da sua conta.'],
    'Primero conecta tu correo.': ['Connect your email first.', 'Conecte seu e-mail primeiro.'], 'Pega la contraseña de aplicación de tu correo.': ['Paste your email’s app password.', 'Cole a senha de app do seu e-mail.'],
    'Escribe el correo desde el que quieres enviar.': ['Enter the email you want to send from.', 'Escreva o e-mail de onde quer enviar.'],
    'Escribe el servidor SMTP de tu correo, por ejemplo smtp.tudominio.com.': ['Enter your email’s SMTP server, e.g. smtp.yourdomain.com.', 'Escreva o servidor SMTP do seu e-mail, por exemplo smtp.seudominio.com.'],
    'Tu proveedor rechazó el usuario o la contraseña. Usa una contraseña de aplicación, no la normal de tu correo.': ['Your provider rejected the username or password. Use an app password, not your normal email password.', 'Seu provedor recusou o usuário ou a senha. Use uma senha de app, não a senha normal do e-mail.'],
    'No encuentro el servidor de correo. Revisa el servidor SMTP o tu conexión a internet.': ['Can’t find the mail server. Check the SMTP server or your internet connection.', 'Não encontro o servidor de e-mail. Confira o servidor SMTP ou sua internet.'],
    'El servidor de correo no respondió. Revisa el servidor y el puerto, o prueba otra vez en un momento.': ['The mail server didn’t respond. Check the server and port, or try again in a moment.', 'O servidor de e-mail não respondeu. Confira o servidor e a porta, ou tente de novo em instantes.'],
    'Tu proveedor no dejó salir el correo (límite diario o filtro de spam). Espera un rato antes de seguir.': ['Your provider blocked the email (daily limit or spam filter). Wait a while before continuing.', 'Seu provedor bloqueou o e-mail (limite diário ou filtro de spam). Espere um pouco antes de continuar.'],
    'Tu proveedor pidió esperar (demasiados envíos seguidos). Prueba otra vez en unos minutos.': ['Your provider asked to wait (too many emails in a row). Try again in a few minutes.', 'Seu provedor pediu para esperar (envios demais seguidos). Tente de novo em alguns minutos.'],
    'El envío se interrumpió. Revísalo y envíalo otra vez.': ['Sending was interrupted. Review it and send it again.', 'O envio foi interrompido. Revise e envie de novo.'],
    'Algo falló en el servidor. Mira la consola.': ['Something failed on the server. Check the console.', 'Algo falhou no servidor. Veja o console.'],
    // perfil público
    'Ciudad base': ['Based in', 'Cidade base'], 'Booking': ['Booking', 'Booking'], 'Escuchar mi mix': ['Listen to my mix', 'Ouvir meu mix'], 'Ver press kit': ['See press kit', 'Ver press kit'],
    'Escribir para booking': ['Contact for booking', 'Escrever para booking'], 'Perfil de booking hecho con Your Virtual Manager.': ['Booking profile made with Your Virtual Manager.', 'Perfil de booking feito com Your Virtual Manager.'],
    'Este perfil no existe': ['This profile doesn’t exist', 'Este perfil não existe'], 'Revisa el enlace o pídele al DJ que te lo mande otra vez.': ['Check the link or ask the DJ to send it again.', 'Confira o link ou peça ao DJ para mandar de novo.'],
    'Perfil no encontrado · Your Virtual Manager': ['Profile not found · Your Virtual Manager', 'Perfil não encontrado · Your Virtual Manager'],
    'Entrar · Your Virtual Manager': ['Log in · Your Virtual Manager', 'Entrar · Your Virtual Manager'], 'Mi panel · Your Virtual Manager': ['My panel · Your Virtual Manager', 'Meu painel · Your Virtual Manager'],
      // rastreo del buscador
    'Rastreando lugares en tu rango…': ['Scanning venues in your range…', 'Rastreando lugares no seu raio…'],
    'Trayendo los lugares de tu base…': ['Loading venues from your database…', 'Trazendo os lugares da sua base…'],
    'Encontrados': ['Found', 'Encontrados'], 'Nuevos': ['New', 'Novos'], 'Tiempo': ['Time', 'Tempo'],
  };

  // Textos con números o nombres: [patrón, inglés, portugués]. Cada traducción puede ser texto con $1 o una función.
  const tr = (s) => t(s); // para traducir partes
  const P = [
    [/^Listo: (\d+) lugares en (\d+:\d\d) · (\d+) nuevos$/, 'Done: $1 venues in $2 · $3 new', 'Pronto: $1 lugares em $2 · $3 novos'],
    [/^Listo: (\d+) lugares en (\d+:\d\d)$/, 'Done: $1 venues in $2', 'Pronto: $1 lugares em $2'],
    [/^(\d+) lugares$/, '$1 venues', '$1 lugares'],
    [/^ ?a (\d+) km o menos de (.+?) · (\d+) con correo(?: · (\d+) ocultos por filtros)?$/,
      (m) => `within ${m[1]} km of ${m[2]} · ${m[3]} with email${m[4] ? ` · ${m[4]} hidden by filters` : ''}`,
      (m) => `a até ${m[1]} km de ${m[2]} · ${m[3]} com e-mail${m[4] ? ` · ${m[4]} ocultos pelos filtros` : ''}`],
    [/^Elegir todos los que tienen correo \((\d+)\)$/, 'Select all with email ($1)', 'Escolher todos com e-mail ($1)'],
    [/^1 lugar elegido$/, '1 venue selected', '1 lugar escolhido'], [/^(\d+) lugares elegidos$/, '$1 venues selected', '$1 lugares escolhidos'],
    [/^Escribir a los (\d+)$/, 'Write to all $1', 'Escrever aos $1'], [/^Enviar a los (\d+)$/, 'Send to all $1', 'Enviar aos $1'],
    [/^Mismo mensaje para (\d+) lugares$/, 'Same message to $1 venues', 'Mesma mensagem para $1 lugares'], [/^Mensaje para (.+)$/, 'Message to $1', 'Mensagem para $1'],
    [/^Vista previa: así le llega a (.+)$/, 'Preview: this is what $1 gets', 'Pré-visualização: assim chega para $1'],
    [/^Enviados (\d+) de (\d+)$/, '$1 of $2 sent', '$1 de $2 enviados'], [/^Listo: (\d+) de (\d+) enviados$/, 'Done: $1 of $2 sent', 'Pronto: $1 de $2 enviados'],
    [/^· (\d+) con error · /, '· $1 failed · ', '· $1 com erro · '],
    [/^(?:· (\d+) con error )?· (?:enviando a (.+?)…|el siguiente en (\d+) s|preparando…)$/,
      (m) => `${m[1] ? `· ${m[1]} failed ` : ''}· ${m[2] ? `sending to ${m[2]}…` : m[3] ? `next one in ${m[3]} s` : 'getting ready…'}`,
      (m) => `${m[1] ? `· ${m[1]} com erro ` : ''}· ${m[2] ? `enviando para ${m[2]}…` : m[3] ? `o próximo em ${m[3]} s` : 'preparando…'}`],
    [/^(?: · (\d+) con error \(quedaron como borrador con el motivo\))?\.(.*?) ?Hoy llevas (\d+) de (\d+)\.$/,
      (m) => `${m[1] ? ` · ${m[1]} failed (kept as drafts with the reason)` : ''}.${m[2] ? ' ' + tr(m[2].trim()) : ''} Today: ${m[3]} of ${m[4]}.`,
      (m) => `${m[1] ? ` · ${m[1]} com erro (ficaram como rascunho com o motivo)` : ''}.${m[2] ? ' ' + tr(m[2].trim()) : ''} Hoje: ${m[3]} de ${m[4]}.`],
    [/^(.+): ya le escribiste$/, '$1: you already wrote to them', '$1: você já escreveu'], [/^(.+): no tiene correo$/, '$1: has no email', '$1: não tem e-mail'],
    [/^(.+): ya no está en la base$/, '$1: no longer in the database', '$1: não está mais na base'],
    [/^(.+): mismo correo que otro de la lista \((.+)\)$/, '$1: same email as another one on the list ($2)', '$1: mesmo e-mail que outro da lista ($2)'],
    [/^(\d+) quedaron como borrador: llegaste al tope de (\d+) correos por día\.$/, '$1 kept as drafts: you hit the limit of $2 emails a day.', '$1 ficaram como rascunho: você chegou ao limite de $2 e-mails por dia.'],
    [/^(\d+) borradores listos en Mensajes\.(?: (\d+) no se crearon \(ya les escribiste o no tienen correo\)\.)?$/,
      (m) => `${m[1]} drafts ready in Messages.${m[2] ? ` ${m[2]} weren’t created (already contacted or no email).` : ''}`,
      (m) => `${m[1]} rascunhos prontos em Mensagens.${m[2] ? ` ${m[2]} não foram criados (já contatados ou sem e-mail).` : ''}`],
    [/^Envío terminado: (\d+) correos enviados(?:, (\d+) con error)?\.$/, (m) => `Sending finished: ${m[1]} emails sent${m[2] ? `, ${m[2]} failed` : ''}.`, (m) => `Envio terminado: ${m[1]} e-mails enviados${m[2] ? `, ${m[2]} com erro` : ''}.`],
    [/^Prueba enviada a (.+)\. Revisa tu bandeja\.$/, 'Test sent to $1. Check your inbox.', 'Teste enviado para $1. Confira sua caixa de entrada.'],
    [/^Las propuestas salen desde (.+)\. Hoy llevas (\d+) de (\d+) correos\.$/, 'Pitches go out from $1. Today: $2 of $3 emails.', 'As propostas saem de $1. Hoje: $2 de $3 e-mails.'],
    [/^Si hay una cuenta con (.+), te llega un correo en unos minutos\. Revisa también el spam\.$/, 'If there’s an account with $1, an email is on its way. Check your spam folder too.', 'Se existe uma conta com $1, um e-mail chega em alguns minutos. Confira também o spam.'],
    [/^Ya enviaste (\d+) correos hoy, el tope diario para cuidar tu cuenta\. Sigue mañana\.$/, 'You’ve sent $1 emails today, the daily limit that protects your account. Continue tomorrow.', 'Você já enviou $1 e-mails hoje, o limite diário para proteger sua conta. Continue amanhã.'],
    [/^(\d+) resultados en la web, (\d+) nuevos en tu base\.$/, '$1 results on the web, $2 new in your database.', '$1 resultados na web, $2 novos na sua base.'],
    [/^Guardado\. Centro del rango: (.+)\.$/, 'Saved. Range center: $1.', 'Salvo. Centro do raio: $1.'],
    [/^No se pudo enviar: (.+)$/, 'Couldn’t send: $1', 'Não foi possível enviar: $1'],
    [/^El enlace de (.+) no es válido\.$/, 'The $1 link isn’t valid.', 'O link do $1 não é válido.'],
    [/^Ese enlace no es de (.+)\. Pega el enlace de tu perfil\.$/, 'That link isn’t from $1. Paste your profile link.', 'Esse link não é do $1. Cole o link do seu perfil.'],
    [/^No encontré la ciudad "(.+)"\. Prueba con "Ciudad, País"\.$/, 'Couldn’t find the city "$1". Try "City, Country".', 'Não encontrei a cidade "$1". Tente "Cidade, País".'],
    // motor
    [/^Fuentes: mapa abierto, webs de los lugares(.*?)\.(?: Sin (.+): faltan sus claves en \.env\.)?$/,
      (m) => `Sources: open map, venue websites${m[1].replace(/IA en la web/, 'AI on the web').replace(/ hoy\)/g, ' today)')}.${m[2] ? ` No ${m[2].replace(' ni ', ' or ').replace('IA', 'AI')}: their keys are missing in .env.` : ''}`,
      (m) => `Fontes: mapa aberto, sites dos lugares${m[1].replace(/IA en la web/, 'IA na web').replace(/ hoy\)/g, ' hoje)')}.${m[2] ? ` Sem ${m[2].replace(' ni ', ' nem ')}: faltam as chaves no .env.` : ''}`],
    [/^Barriendo el mapa abierto a (\d+) km(…?)$/, 'Sweeping the open map at $1 km$2', 'Varrendo o mapa aberto a $1 km$2'],
    [/^Leyendo la web de (.+?)( · .*)?$/, (m) => `Reading ${m[1]}’s website${m[2] ? tr(m[2]) : ''}`, (m) => `Lendo o site de ${m[1]}${m[2] ? tr(m[2]) : ''}`],
    [/^· Barriendo el mapa abierto a (\d+) km$/, '· Sweeping the open map at $1 km', '· Varrendo o mapa aberto a $1 km'],
    [/^Buscando en la web con IA: (.+)$/, 'Searching the web with AI: $1', 'Buscando na web com IA: $1'],
    [/^Buscando el contacto de (.+) con IA$/, 'Finding $1’s contact with AI', 'Buscando o contato de $1 com IA'],
    [/^Web de (.+?): sin datos de contacto$/, '$1 website: no contact details', 'Site de $1: sem dados de contato'],
    [/^Web de (.+?): (\d+) correo\(s\)(.*)$/, (m) => `${m[1]} website: ${m[2]} email(s)${m[3].replace(/ · música: (.+)$/, (_, e) => ` · music: ${escenas(e)}`)}`, (m) => `Site de ${m[1]}: ${m[2]} e-mail(s)${m[3].replace(/ · música: (.+)$/, (_, e) => ` · música: ${escenas(e)}`)}`],
    [/^Web de (.+?): (.+)$/, '$1 website: $2', 'Site de $1: $2'],
    [/^No se pudo leer la web de (.+?): (.+)$/, 'Couldn’t read $1’s website: $2', 'Não foi possível ler o site de $1: $2'],
    [/^Mapa abierto a (\d+) km: (\d+) lugares \((\d+) nuevos en la base\)$/, 'Open map at $1 km: $2 venues ($3 new in the database)', 'Mapa aberto a $1 km: $2 lugares ($3 novos na base)'],
    [/^Envío en lote: (\d+) correos enviados, (\d+) con error$/, 'Batch send: $1 emails sent, $2 failed', 'Envio em lote: $1 e-mails enviados, $2 com erro'],
    [/^(Respuesta|Sin interés) de (.+): ajusté el puntaje de lugares parecidos$/, (m) => `${m[1] === 'Respuesta' ? 'Reply' : 'No interest'} from ${m[2]}: adjusted the score of similar venues`, (m) => `${m[1] === 'Respuesta' ? 'Resposta' : 'Sem interesse'} de ${m[2]}: ajustei a pontuação de lugares parecidos`],
    [/^(.+) · (\d+) nuevos · (\d+) con contacto(?: · (\d+) respuestas)?$/, (m) => `${m[1]} · ${m[2]} new · ${m[3]} with contact${m[4] ? ` · ${m[4]} replies` : ''}`, (m) => `${m[1]} · ${m[2]} novos · ${m[3]} com contato${m[4] ? ` · ${m[4]} respostas` : ''}`],
    // tarjetas y mapa
    [/^(Discoteca|Bar|Sala de eventos|Evento|Agencia|Mánager|Colectivo \/ promotora)( · .*)$/, (m) => tr(m[1]) + m[2], (m) => tr(m[1]) + m[2]],
    [/^(.+): tu música$/, (m) => `${escenas(m[1])}: your music`, (m) => `${escenas(m[1])}: sua música`],
    [/^(.+): cerca de tu estilo$/, (m) => `${escenas(m[1])}: close to your style`, (m) => `${escenas(m[1])}: perto do seu estilo`],
    [/^pone (.+)$/, (m) => `plays ${escenas(m[1])}`, (m) => `toca ${escenas(m[1])}`],
    [/^([\d.]+)★ en Google \((\d+)\)$/, '$1★ on Google ($2)', '$1★ no Google ($2)'],
    [/^Datos de: (.+)$/, (m) => 'Data from: ' + m[1].replace('Su web', 'Their website').replace('Mapa', 'Map').replace('IA', 'AI').replace(' · ubicación aproximada', ' · approximate location'),
      (m) => 'Dados de: ' + m[1].replace('Su web', 'O site').replace(' · ubicación aproximada', ' · localização aproximada')],
    [/^Tú: (.+)$/, 'You: $1', 'Você: $1'],
    // mensajes
    [/^(Correo|WhatsApp|Instagram) · (.+)$/, (m) => `${m[1] === 'Correo' ? 'Email' : m[1]} · ${tr(m[2])}`, (m) => `${m[1] === 'Correo' ? 'E-mail' : m[1]} · ${tr(m[2])}`],
    [/^(Escrito con IA a partir de tu perfil\.|Escrito con la plantilla\.|Mensaje para varios lugares\.) (Nada se envía hasta que pulses el botón de enviar\.|Enviado el (.+)\.)$/,
      (m) => `${{ 'Escrito con IA a partir de tu perfil.': 'Written with AI from your profile.', 'Escrito con la plantilla.': 'Written with the template.', 'Mensaje para varios lugares.': 'Message to several venues.' }[m[1]]} ${m[3] ? `Sent on ${m[3]}.` : 'Nothing is sent until you press the send button.'}`,
      (m) => `${{ 'Escrito con IA a partir de tu perfil.': 'Escrito com IA a partir do seu perfil.', 'Escrito con la plantilla.': 'Escrito com o modelo.', 'Mensaje para varios lugares.': 'Mensagem para vários lugares.' }[m[1]]} ${m[3] ? `Enviado em ${m[3]}.` : 'Nada é enviado até você clicar no botão de enviar.'}`],
    [/^¿Enviar este correo a (.+) desde (.+)\?$/, 'Send this email to $1 from $2?', 'Enviar este e-mail para $1 de $2?'],
    [/^¿Enviar (este correo|(\d+) correos) desde (.+)\?$/, (m) => `Send ${m[2] ? `${m[2]} emails` : 'this email'} from ${m[3]}?`, (m) => `Enviar ${m[2] ? `${m[2]} e-mails` : 'este e-mail'} de ${m[3]}?`],
    [/^Cada club recibe su propio correo\.$/, 'Each club gets its own email.', 'Cada clube recebe seu próprio e-mail.'],
    [/^¿Desconectar tu correo\? La app deja de enviar por ti hasta que lo conectes otra vez\.$/, 'Disconnect your email? The app stops sending for you until you connect it again.', 'Desconectar seu e-mail? O app deixa de enviar por você até conectar de novo.'],
    [/^Automático \(según tu país: (.+)\)$/, 'Automatic (from your country: $1)', 'Automático (pelo seu país: $1)'],
    [/^Automático \((.+)\)$/, 'Automatic ($1)', 'Automático ($1)'],
    [/^Foto de (.+)$/, 'Photo of $1', 'Foto de $1'],
  ];
  const ESC = { 'melódico': ['melodic', 'melódico'], 'salsa y tropical': ['salsa and tropical', 'salsa e tropical'], 'música popular': ['regional music', 'música popular'], 'jazz y soul': ['jazz and soul', 'jazz e soul'] };
  const escenas = (s) => s.split(', ').map(x => ESC[x]?.[idx()] ?? x).join(', ');

  const DISPONIBLES = ['es', 'en', 'pt'];
  let lang = 'es';
  const idx = () => (lang === 'en' ? 0 : 1);
  const limpio = (s) => s.replace(/\s+/g, ' ').trim();

  function t(s) {
    if (lang === 'es' || s == null) return s;
    const k = limpio(String(s));
    if (!k) return s;
    // conserva los espacios de los bordes (en "Sale desde tu correo <b>…</b>" el espacio importa)
    const conBordes = (out) => String(s).replace(/\S[\s\S]*\S|\S/, () => out);
    const d = D[k];
    if (d) return conBordes(d[idx()]);
    for (const [re, en, pt] of P) {
      const m = k.match(re);
      if (!m) continue;
      const r = lang === 'en' ? en : pt;
      return conBordes(typeof r === 'function' ? r(m) : k.replace(re, r));
    }
    return s;
  }

  // ---------- recorre la página y traduce texto y atributos
  const SALTAR = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'NOSCRIPT']);
  const ATRIBUTOS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-valuetext', 'data-sent', 'data-failed', 'data-sending', 'data-fix'];
  // Lo que escribe el DJ o viene de los lugares (nombres, bios, descripciones) no se traduce
  const AJENO = '[data-no-traducir], .lugar h3, .lugar .desc, [data-t-nombre], [data-t-bio], [data-nombre], [data-bio], .bandeja b, .destinos li, .editor h2, [data-previa]';
  const saltar = (el) => !el || SALTAR.has(el.tagName) || !!el.closest(AJENO);
  function traducirTexto(n) {
    if (saltar(n.parentElement)) return;
    const nuevo = t(n.nodeValue);
    if (nuevo !== n.nodeValue) n.nodeValue = nuevo;
  }
  function traducirAtributos(el, nombres = ATRIBUTOS) {
    if (saltar(el)) return;
    for (const a of nombres) { const v = el.getAttribute(a); if (v == null) continue; const nv = t(v); if (nv !== v) el.setAttribute(a, nv); }
  }
  function traducirNodo(n) {
    if (n.nodeType === 3) return traducirTexto(n);
    if (n.nodeType !== 1) return;
    traducirAtributos(n);
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let x = w.nextNode(); x; x = w.nextNode()) x.nodeType === 3 ? traducirTexto(x) : traducirAtributos(x);
  }
  let obs = null;
  function vigilar() {
    if (obs) return;
    obs = new MutationObserver((cambios) => {
      for (const c of cambios) {
        if (c.type === 'characterData') traducirTexto(c.target);
        else if (c.type === 'attributes') traducirAtributos(c.target, [c.attributeName]);
        else c.addedNodes.forEach(traducirNodo);
      }
    });
    obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  }
  // confirm() y el título de la pestaña también
  const confirmar = window.confirm.bind(window);
  window.confirm = (texto) => confirmar(String(texto).split('\n').map(l => l.startsWith('· ') ? l : t(l)).join('\n'));

  function poner(nuevo) {
    nuevo = DISPONIBLES.includes(nuevo) ? nuevo : 'es';
    const antes = lang;
    lang = nuevo;
    document.documentElement.lang = nuevo;
    try { localStorage.setItem('yvm-idioma', nuevo); } catch {}
    if (antes !== 'es' && nuevo !== antes) { location.reload(); return; } // volver al original: se recarga la página
    if (nuevo !== 'es') { traducirNodo(document.body); document.title = t(document.title); vigilar(); }
  }
  // Antes de saber el país del DJ: el último idioma usado en este aparato, o el del navegador
  function inicial() {
    let guardado = ''; try { guardado = localStorage.getItem('yvm-idioma') || ''; } catch {}
    const nav = (navigator.language || 'es').slice(0, 2).toLowerCase();
    return guardado || (DISPONIBLES.includes(nav) ? nav : 'en');
  }
  // otra página suma sus textos: I18N.sumar({ 'es': ['en', 'pt'] }, [[/re/, en, pt]])
  function sumar(d = {}, p = []) { Object.assign(D, d); P.unshift(...p); }
  window.I18N = { t, poner, inicial, sumar, get idioma() { return lang; } };
  const titulo = new MutationObserver(() => { if (lang !== 'es') { const n = t(document.title); if (n !== document.title) document.title = n; } });
  document.addEventListener('DOMContentLoaded', () => { const el = document.querySelector('title'); if (el) titulo.observe(el, { childList: true, characterData: true, subtree: true }); });
})();

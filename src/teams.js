// Microsoft Teams: enlace para abrir el chat con alguien. Los avisos en un canal los manda el servidor (backend.teams).

/** Teams busca a la persona por su email: tiene que ser el mismo con el que entra a Teams. */
export const teamsChat = (email) => `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}`;

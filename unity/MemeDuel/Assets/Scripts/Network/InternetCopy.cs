namespace MemeDuel
{
    // In DuelLanguage.Codes order. The online beta is optional and independent
    // of the LAN dictionaries installed by the offline player.
    internal static class InternetCopy
    {
        static readonly string[] create={
            "TẠO PHÒNG INTERNET","CREATE ONLINE ROOM","オンラインルーム作成","온라인 방 만들기",
            "创建在线房间","建立線上房間","CREAR SALA EN LÍNEA","CRIAR SALA ONLINE",
            "CRÉER UN SALON EN LIGNE","ONLINE-RAUM ERSTELLEN","CREA STANZA ONLINE"
        };
        static readonly string[] host={
            "Chọn người đi trước rồi tạo phòng. Gửi riêng lời mời cho bạn đấu. Trên máy kia, chọn Internet • Beta → Vào phòng rồi dán cả dòng.",
            "Choose who starts, then create a room. Send the invite privately. Your friend selects Internet • Beta → Join and pastes the whole line.",
            "先攻を決めてルームを作り、招待を対戦相手だけに送ります。相手は Internet • Beta から参加を選び、招待を一行すべて貼り付けます。",
            "선공을 정하고 방을 만든 뒤 상대에게만 초대장을 보내세요. 상대는 Internet • Beta에서 참가를 선택하고 초대장 전체를 붙여 넣으세요.",
            "选择先手并创建房间，私发邀请给对手。对方在 Internet • Beta 中选择加入房间，粘贴整行邀请。",
            "選擇先攻並建立房間，私訊傳送邀請給對手。對方在 Internet • Beta 選擇加入房間，再貼上整行邀請。",
            "Elige quién empieza y crea la sala. Envía la invitación en privado. Tu amigo debe entrar en Internet • Beta, elegir Unirse y pegar toda la línea.",
            "Escolha quem começa e crie a sala. Envie o convite em privado. Em Internet • Beta, seu amigo escolhe entrar e cola a linha inteira.",
            "Choisissez qui commence et créez le salon. Envoyez l’invitation en privé. Votre ami choisit Internet • Beta puis Rejoindre et colle toute la ligne.",
            "Wähle den Startspieler und erstelle den Raum. Sende die Einladung privat. Dein Freund wählt Internet • Beta, dann Beitreten und fügt die ganze Zeile ein.",
            "Scegli chi inizia e crea la stanza. Invia l’invito in privato. L’altra persona sceglie Internet • Beta, poi Entra e incolla tutta la riga."
        };
        static readonly string[] warning={
            "Chỉ đấu với người bạn tin tưởng. Kết nối trực tiếp có thể lộ IP cho đối thủ. Bản thử có thể dùng máy chuyển tiếp của n0.",
            "Play only with trusted friends. A direct connection can reveal your IP to your opponent. The beta may use n0 relays.",
            "信頼できる相手とだけ遊んでください。直接接続では相手に IP が見える場合があります。ベータ版は n0 の中継を使用することがあります。",
            "믿을 수 있는 친구와만 플레이하세요. 직접 연결하면 상대에게 IP가 노출될 수 있습니다. 베타는 n0 릴레이를 사용할 수 있습니다.",
            "仅与信任的朋友对战。直连可能向对手暴露你的 IP。测试版可能使用 n0 中继。",
            "只與信任的朋友對戰。直接連線可能向對手顯示你的 IP。測試版可能使用 n0 中繼。",
            "Juega solo con personas de confianza. Una conexión directa puede mostrar tu IP al rival. La beta puede usar retransmisores de n0.",
            "Jogue apenas com quem você confia. A conexão direta pode revelar seu IP ao oponente. A versão beta pode usar retransmissores da n0.",
            "Jouez avec des proches de confiance. Une connexion directe peut révéler votre IP à l’adversaire. La bêta peut utiliser les relais de n0.",
            "Spiele nur mit vertrauten Personen. Direkte Verbindungen können deine IP offenlegen. Die Beta kann n0-Relays nutzen.",
            "Gioca solo con persone fidate. Una connessione diretta può rivelare il tuo IP all’avversario. La beta può usare i relay di n0."
        };
        static readonly string[] failure={
            "Kết nối Internet bị gián đoạn. Kiểm tra mạng, mở lại phòng và gửi lời mời mới.",
            "Internet connection failed. Check your network, reopen the room and send a new invite.",
            "接続に失敗しました。ネットワークを確認し、ルームを作り直して新しい招待を送ってください。",
            "인터넷 연결 실패. 네트워크를 확인한 뒤 방을 다시 만들고 새 초대장을 보내세요.",
            "互联网连接失败。请检查网络，重新开房并发送新邀请。","網路連線失敗。請檢查網路，重新開房並傳送新邀請。",
            "Falló la conexión. Revisa la red, vuelve a abrir la sala y envía otra invitación.",
            "Falha na conexão. Confira a rede, reabra a sala e envie outro convite.",
            "Échec de la connexion. Vérifiez le réseau, recréez le salon et envoyez une nouvelle invitation.",
            "Verbindung fehlgeschlagen. Prüfe dein Netzwerk, öffne den Raum erneut und sende eine neue Einladung.",
            "Connessione non riuscita. Controlla la rete, riapri la stanza e invia un nuovo invito."
        };
        static readonly string[] invalid={
            "Hãy sao chép toàn bộ lời mời Internet bắt đầu bằng MD1. rồi dán lại.",
            "Copy the complete Internet invite starting with MD1. and paste it again.",
            "MD1. で始まる招待をすべてコピーし、貼り直してください。","MD1.으로 시작하는 초대장 전체를 다시 복사해 붙여 넣으세요.",
            "请重新复制并粘贴以 MD1. 开头的完整邀请。","請重新複製並貼上以 MD1. 開頭的完整邀請。",
            "Copia y pega de nuevo la invitación completa que empieza con MD1.",
            "Copie e cole de novo o convite inteiro que começa com MD1.",
            "Copiez et collez à nouveau l’invitation complète commençant par MD1.",
            "Kopiere die ganze Einladung ab MD1. und füge sie erneut ein.",
            "Copia e incolla di nuovo tutto l’invito che inizia con MD1."
        };
        static readonly string[] failedCopy={
            "Chưa sao chép được. Hãy thử lại.","Couldn’t copy. Try again.","コピーできません。再試行してください。","복사 실패. 다시 시도하세요.",
            "复制失败，请重试。","複製失敗，請重試。","No se pudo copiar. Inténtalo de nuevo.","Falha ao copiar. Tente de novo.",
            "Échec de la copie. Réessayez.","Kopieren fehlgeschlagen. Erneut versuchen.","Copia non riuscita. Riprova."
        };
        public static string Create=>create[DuelLanguage.Current];
        public static string Host=>host[DuelLanguage.Current];
        public static string Warning=>warning[DuelLanguage.Current];
        public static string Failure=>failure[DuelLanguage.Current];
        public static string Invalid=>invalid[DuelLanguage.Current];
        public static string CopyFailed=>failedCopy[DuelLanguage.Current];
    }
}

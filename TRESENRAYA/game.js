// =============================
// CLASE PRINCIPAL DEL JUEGO TRES EN RAYA
// =============================
class TicTacToeGame {
    constructor() {
        this.playerName = "Jugador";
        this.playerEmail = "";
        this.playerSymbol = "X";
        this.cpuSymbol = "O";
        this.mode = "cpu"; // cpu, 2p, online
        this.difficulty = "easy"; // easy, medium, hard
        this.currentPlayer = "X";
        this.board = Array(9).fill("");
        this.cells = [];
        this.winningCombos = [
            [0,1,2], [3,4,5], [6,7,8],
            [0,3,6], [1,4,7], [2,5,8],
            [0,4,8], [2,4,6]
        ];
        this.stats = { wins: 0, ties: 0, losses: 0 };
        this.movements = [];
        this.startTime = null;
        this.isLoggedIn = false;
        this.currentUser = null;
        
        // Variables para juego en línea
        this.gameId = null;
        this.isHost = false;
        this.opponentName = null;
        this.gameRef = null;
        this.isOnlineGame = false;

        // ✅ PROPIEDADES DE FIREBASE
        this.userStats = { gamesPlayed: 0, gamesWon: 0, gamesLost: 0 };
        this.currentGameId = null;
        this.isGuest = false;

        this.init();
    }

    async init() {
        console.log("🔍 Inicializando juego...");
        
        // ✅ INICIALIZAR FIREBASE
        this.initializeFirebase();
        
        // Referencias DOM
        this.registrationScreen = document.getElementById('registration-screen');
        this.loginScreen = document.getElementById('login-screen');
        this.catalog = document.getElementById('catalog');
        this.gameArea = document.getElementById('game-area');
        this.setupScreen = document.getElementById('setup-screen');
        this.gameBoard = document.getElementById('game-tres-en-raya');
        this.backBtn = document.getElementById('back');
        this.backToPanelBtn = document.getElementById('back-to-panel');
        this.titleEl = document.getElementById('game-title');
        this.statusEl = document.getElementById('status');
        this.startGameBtn = document.getElementById('start-game-btn');
        this.resetBtn = document.getElementById('reset');
        this.homeBtn = document.getElementById('home');
        this.statsEl = document.getElementById('stats');
        this.welcomePlayer = document.getElementById('welcome-player');

        console.log("🔍 Elementos DOM encontrados:");
        console.log("- registrationScreen:", !!this.registrationScreen);
        console.log("- loginScreen:", !!this.loginScreen);
        console.log("- catalog:", !!this.catalog);
        console.log("- gameArea:", !!this.gameArea);
        console.log("- welcomePlayer:", !!this.welcomePlayer);

        // Eventos de navegación
        this.backBtn.addEventListener('click', () => this.showCatalog());
        this.backToPanelBtn.addEventListener('click', () => this.goToPanel());
        this.startGameBtn.addEventListener('click', () => this.startGame());
        this.resetBtn.addEventListener('click', () => this.resetGame());
        this.homeBtn.addEventListener('click', () => this.showCatalog());

        // Eventos de registro y login
        this.setupAuthEvents();

        // Modo cambio
        const modeRadios = document.querySelectorAll('input[name="mode"]');
        modeRadios.forEach(radio => {
            radio.addEventListener('change', (e) => {
                const difficultyGroup = document.getElementById('difficulty-group');
                const onlineGroup = document.getElementById('online-group');
                
                if (e.target.value === 'cpu') {
                    difficultyGroup.style.display = 'block';
                    onlineGroup.style.display = 'none';
                } else if (e.target.value === 'online') {
                    difficultyGroup.style.display = 'none';
                    onlineGroup.style.display = 'block';
                } else {
                    difficultyGroup.style.display = 'none';
                    onlineGroup.style.display = 'none';
                }
            });
        });

        // Mostrar pantalla de registro inicialmente
        console.log("🔍 Mostrando pantalla de registro inicial");
        this.showRegistrationScreen();
        
        // Manejar clics en catálogo
        document.querySelectorAll('.game-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!card.classList.contains('disabled')) {
                    this.showSetup();
                }
            });
        });

        // Botones "Volver al Panel" en todas las pantallas
        const goToPanelBtns = document.querySelectorAll('#go-to-panel, #go-to-panel-login');
        console.log("🔍 Botones 'Volver al Panel' encontrados:", goToPanelBtns.length);
        goToPanelBtns.forEach((btn, index) => {
            console.log(`🔍 Botón ${index + 1}:`, btn.id);
            btn.addEventListener('click', () => {
                console.log("🔍 Botón 'Volver al Panel' clickeado");
                this.goToPanel();
            });
        });

        // Botón de prueba del panel
        const testPanelBtn = document.getElementById('test-panel');
        if (testPanelBtn) {
            console.log("🔍 Botón 'Test Panel' encontrado");
            testPanelBtn.addEventListener('click', () => {
                console.log("🔍 Botón 'Test Panel' clickeado");
                this.testPanelNavigation();
            });
        }

        // Botón de logout
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }

        // ✅ EVENTOS DE TABLA DE LÍDERES
        const leaderboardBtn = document.getElementById('leaderboard-btn');
        const closeLeaderboardBtn = document.getElementById('close-leaderboard');
        
        if (leaderboardBtn) {
            leaderboardBtn.addEventListener('click', () => this.showLeaderboard());
        }
        
        if (closeLeaderboardBtn) {
            closeLeaderboardBtn.addEventListener('click', () => this.hideLeaderboard());
        }
        
        // ✅ EVENTOS DE PESTAÑAS DE TABLA DE LÍDERES
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.loadLeaderboard(btn.dataset.tab);
            });
        });

        // Verificar si hay un juego en línea pendiente
        this.checkForOnlineGame();
    }

    // ✅ MÉTODOS DE FIREBASE
    initializeFirebase() {
        // Escuchar cambios en el estado de autenticación
        auth.onAuthStateChanged((user) => {
            if (user) {
                this.currentUser = user;
                this.isGuest = false;
                this.loadUserStats();
                console.log("✅ Usuario autenticado:", user.email);
            } else {
                this.currentUser = null;
                this.isGuest = false;
                console.log("❌ Usuario no autenticado");
            }
        });
    }

    async register() {
        const name = document.getElementById('player-name-reg').value.trim();
        const email = document.getElementById('player-email').value.trim();
        const password = document.getElementById('player-password').value;
        const messageEl = document.getElementById('registration-message');

        // Validar que el nombre no esté vacío
        if (!name) {
            this.showMessage(messageEl, 'Por favor ingresa tu nombre completo', 'error');
            return;
        }

        try {
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            // Crear perfil de usuario en Firestore
            await db.collection('users').doc(userCredential.user.uid).set({
                name: name,
                email: email,
                gamesPlayed: 0,
                gamesWon: 0,
                gamesLost: 0,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            this.showMessage(messageEl, `¡Bienvenido ${name}! Registro exitoso`, 'success');
            
            // Limpiar formulario
            document.getElementById('player-name-reg').value = '';
            document.getElementById('player-email').value = '';
            document.getElementById('player-password').value = '';
            
            // Cambiar a pantalla de login después de un breve delay
            setTimeout(() => {
                this.showLoginScreen();
            }, 2000);
            
        } catch (error) {
            if (error.code === 'auth/email-already-in-use') {
                this.showMessage(messageEl, 'El usuario ya está registrado. Puedes iniciar sesión con tu correo y contraseña', 'error');
                setTimeout(() => {
                    this.showLoginScreen();
                }, 2000);
            } else {
                this.showMessage(messageEl, this.getErrorMessage(error.code), 'error');
            }
        }
    }

    async login() {
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const messageEl = document.getElementById('login-message');

        try {
            await auth.signInWithEmailAndPassword(email, password);
            this.showMessage(messageEl, 'Inicio de sesión exitoso', 'success');
            
            // Limpiar formulario
            document.getElementById('login-email').value = '';
            document.getElementById('login-password').value = '';
            
        } catch (error) {
            this.showMessage(messageEl, this.getErrorMessage(error.code), 'error');
        }
    }

    async logout() {
        try {
            await auth.signOut();
            this.showRegistrationScreen();
            console.log("✅ Sesión cerrada");
        } catch (error) {
            console.error('Error al cerrar sesión:', error);
        }
    }

    getErrorMessage(errorCode) {
        const messages = {
            'auth/user-not-found': 'Usuario no encontrado',
            'auth/wrong-password': 'Contraseña incorrecta',
            'auth/email-already-in-use': 'El correo ya está registrado',
            'auth/weak-password': 'La contraseña es muy débil',
            'auth/invalid-email': 'Correo electrónico inválido',
            'auth/too-many-requests': 'Demasiados intentos. Intenta más tarde'
        };
        return messages[errorCode] || 'Error desconocido';
    }

    showMessage(element, message, type) {
        element.textContent = message;
        element.className = `message ${type}`;
    }

    async loadUserStats() {
        if (!this.currentUser) return;

        try {
            const userDoc = await db.collection('users').doc(this.currentUser.uid).get();
            if (userDoc.exists) {
                this.userStats = userDoc.data();
                this.updateUserStatsDisplay();
            }
        } catch (error) {
            console.error('Error al cargar estadísticas:', error);
        }
    }

    updateUserStatsDisplay() {
        const gamesPlayedEl = document.getElementById('games-played');
        const gamesWonEl = document.getElementById('games-won');
        const winPercentageEl = document.getElementById('win-percentage');

        if (gamesPlayedEl) gamesPlayedEl.textContent = this.userStats.gamesPlayed || 0;
        if (gamesWonEl) gamesWonEl.textContent = this.userStats.gamesWon || 0;
        
        const winPercentage = this.userStats.gamesPlayed > 0 ? 
            ((this.userStats.gamesWon || 0) / this.userStats.gamesPlayed * 100).toFixed(1) : 0;
        if (winPercentageEl) winPercentageEl.textContent = `${winPercentage}%`;
    }

    async saveGameResult(result) {
        if (!this.currentUser) return;

        try {
            // Actualizar estadísticas del usuario
            const userRef = db.collection('users').doc(this.currentUser.uid);
            const updates = {
                gamesPlayed: firebase.firestore.FieldValue.increment(1)
            };

            if (result === 'win') {
                updates.gamesWon = firebase.firestore.FieldValue.increment(1);
            } else if (result === 'loss') {
                updates.gamesLost = firebase.firestore.FieldValue.increment(1);
            }

            await userRef.update(updates);
            
            // Actualizar estadísticas locales
            this.userStats.gamesPlayed++;
            if (result === 'win') this.userStats.gamesWon++;
            else if (result === 'loss') this.userStats.gamesLost++;
            
            this.updateUserStatsDisplay();

            // Guardar resultado de la partida
            if (this.currentGameId) {
                await db.collection('games').doc(this.currentGameId).update({
                    result: result,
                    completedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
        } catch (error) {
            console.error('Error al guardar resultado:', error);
        }
    }

    async checkForOnlineGame() {
        const urlParams = new URLSearchParams(window.location.search);
        const gameId = urlParams.get('gameId');
        
        if (gameId) {
            try {
                const gameDoc = await db.collection('onlineGames').doc(gameId).get();
                if (gameDoc.exists) {
                    const gameData = gameDoc.data();
                    if (gameData.status === 'waiting') {
                        await this.joinOnlineGame(gameId, gameData);
                    } else if (gameData.status === 'active') {
                        await this.reconnectToGame(gameId, gameData);
                    }
                }
            } catch (error) {
                console.error('Error verificando juego en línea:', error);
            }
        }
    }

    showCatalog() {
        this.catalog.hidden = false;
        this.gameArea.hidden = true;
        this.titleEl.textContent = '';
        this.statusEl.textContent = '';
        this.cleanupOnlineGame();
    }

    goToPanel() {
        console.log("🔍 Intentando volver al panel...");
        // Limpiar juego en línea antes de salir
        this.cleanupOnlineGame();
        
        // Obtener la URL base actual
        const currentUrl = window.location.href;
        const baseUrl = currentUrl.substring(0, currentUrl.lastIndexOf('/'));
        const projectBase = baseUrl.substring(0, baseUrl.lastIndexOf('/'));
        
        console.log("🔍 URL actual:", currentUrl);
        console.log("🔍 Base del proyecto:", projectBase);
        
        // Construir la ruta al panel
        const panelPath = `${projectBase}/PANEL/paneljuegos.html`;
        console.log("🔍 Ruta del panel:", panelPath);
        
        try {
            // Intentar redirección
            window.location.href = panelPath;
            console.log("✅ Redirección iniciada");
        } catch (error) {
            console.error("❌ Error en redirección:", error);
            
            // Fallback 1: Intentar con ruta relativa
            try {
                window.location.href = '../PANEL/paneljuegos.html';
                console.log("✅ Redirección con ruta relativa");
            } catch (error2) {
                console.error("❌ Error en redirección relativa:", error2);
                
                // Fallback 2: Abrir en nueva ventana
                try {
                    window.open(panelPath, '_blank');
                    console.log("✅ Abriendo en nueva ventana");
                } catch (error3) {
                    console.error("❌ Error abriendo nueva ventana:", error3);
                    alert('Error navegando al panel. Por favor, navega manualmente a: ' + panelPath);
                }
            }
        }
    }

    testPanelNavigation() {
        console.log("🔧 Iniciando test de navegación al panel...");
        
        // Mostrar información de debug
        const currentUrl = window.location.href;
        const baseUrl = currentUrl.substring(0, currentUrl.lastIndexOf('/'));
        const projectBase = baseUrl.substring(0, baseUrl.lastIndexOf('/'));
        const panelPath = `${projectBase}/PANEL/paneljuegos.html`;
        
        const debugInfo = `
🔧 INFORMACIÓN DE DEBUG:
- URL actual: ${currentUrl}
- Base URL: ${baseUrl}
- Proyecto base: ${projectBase}
- Ruta del panel: ${panelPath}

¿Quieres probar la navegación?
        `;
        
        if (confirm(debugInfo)) {
            console.log("🔧 Usuario confirmó, probando navegación...");
            this.goToPanel();
        } else {
            console.log("🔧 Usuario canceló la prueba");
        }
    }

    setupAuthEvents() {
        console.log("🔍 Configurando eventos de autenticación...");
        
        // Formulario de registro
        const registrationForm = document.getElementById('player-registration-form');
        console.log("🔍 Formulario de registro encontrado:", !!registrationForm);
        if (registrationForm) {
            registrationForm.addEventListener('submit', (e) => {
                e.preventDefault();
                console.log("🔍 Formulario de registro enviado");
                this.register();
            });
        }

        // Formulario de login
        const loginForm = document.getElementById('player-login-form');
        console.log("🔍 Formulario de login encontrado:", !!loginForm);
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                console.log("🔍 Formulario de login enviado");
                this.login();
            });
        }

        // Enlaces para cambiar entre registro y login
        const showLoginLink = document.getElementById('show-login');
        const showRegistrationLink = document.getElementById('show-registration');
        
        if (showLoginLink) {
            showLoginLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showLoginScreen();
            });
        }
        
        if (showRegistrationLink) {
            showRegistrationLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showRegistrationScreen();
            });
        }
    }

    showRegistrationScreen() {
        console.log("🔍 Mostrando pantalla de registro");
        this.registrationScreen.hidden = false;
        this.loginScreen.hidden = true;
        this.catalog.hidden = true;
        this.gameArea.hidden = true;
    }

    showLoginScreen() {
        console.log("🔍 Mostrando pantalla de login");
        this.registrationScreen.hidden = true;
        this.loginScreen.hidden = false;
        this.catalog.hidden = true;
        this.gameArea.hidden = true;
    }

    showCatalog() {
        console.log("🔍 Mostrando catálogo de juego");
        this.registrationScreen.hidden = true;
        this.loginScreen.hidden = true;
        this.catalog.hidden = false;
        this.gameArea.hidden = true;
        this.titleEl.textContent = '';
        this.statusEl.textContent = '';
        this.cleanupOnlineGame();
        
        // Actualizar información del usuario
        if (this.currentUser) {
            const welcomePlayer = document.getElementById('welcome-player');
            if (welcomePlayer) {
                const displayName = this.userStats.name || this.currentUser.email.split('@')[0];
                welcomePlayer.textContent = displayName;
            }
            this.updateUserStatsDisplay();
        }
    }

    showLeaderboard() {
        console.log("🔍 Mostrando tabla de líderes");
        const leaderboardScreen = document.getElementById('leaderboard-screen');
        if (leaderboardScreen) {
            leaderboardScreen.hidden = false;
            this.catalog.hidden = true;
            this.loadLeaderboard('wins');
        }
    }

    hideLeaderboard() {
        console.log("🔍 Ocultando tabla de líderes");
        const leaderboardScreen = document.getElementById('leaderboard-screen');
        if (leaderboardScreen) {
            leaderboardScreen.hidden = true;
            this.catalog.hidden = false;
        }
    }

    async loadLeaderboard(type) {
        const leaderboardList = document.getElementById('leaderboard-list');
        leaderboardList.innerHTML = '<div class="loading">Cargando...</div>';

        try {
            let query = db.collection('users');
            
            switch (type) {
                case 'wins':
                    query = query.orderBy('gamesWon', 'desc').limit(10);
                    break;
                case 'games':
                    query = query.orderBy('gamesPlayed', 'desc').limit(10);
                    break;
                case 'percentage':
                    // Para porcentaje, necesitamos calcularlo en el cliente
                    query = query.limit(50);
                    break;
            }

            const snapshot = await query.get();
            const users = [];

            snapshot.forEach(doc => {
                const data = doc.data();
                const winPercentage = data.gamesPlayed > 0 ? 
                    ((data.gamesWon || 0) / data.gamesPlayed * 100).toFixed(1) : 0;
                
                users.push({
                    id: doc.id,
                    name: data.name,
                    email: data.email,
                    gamesPlayed: data.gamesPlayed || 0,
                    gamesWon: data.gamesWon || 0,
                    gamesLost: data.gamesLost || 0,
                    winPercentage: parseFloat(winPercentage)
                });
            });

            // Ordenar por porcentaje si es necesario
            if (type === 'percentage') {
                users.sort((a, b) => b.winPercentage - a.winPercentage);
                users.splice(10); // Limitar a 10
            }

            this.displayLeaderboard(users, type);
        } catch (error) {
            console.error('Error al cargar tabla de líderes:', error);
            leaderboardList.innerHTML = '<div class="error">Error al cargar datos</div>';
        }
    }

    displayLeaderboard(users, type) {
        const leaderboardList = document.getElementById('leaderboard-list');
        
        if (users.length === 0) {
            leaderboardList.innerHTML = '<div class="no-data">No hay datos disponibles</div>';
            return;
        }

        const listHTML = users.map((user, index) => {
            const medal = index < 3 ? ['🥇', '🥈', '🥉'][index] : `${index + 1}.`;
            const displayName = user.name || user.email.split('@')[0];
            
            return `
                <div class="leaderboard-item ${index < 3 ? 'top-three' : ''}">
                    <div class="rank">${medal}</div>
                    <div class="player-info">
                        <div class="player-name">${displayName}</div>
                        <div class="player-stats">
                            <span class="stat">${user.gamesPlayed} partidas</span>
                            <span class="stat">${user.gamesWon} victorias</span>
                            <span class="stat">${user.winPercentage}% victorias</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        leaderboardList.innerHTML = listHTML;
    }

    async handleRegistration() {
        const name = document.getElementById('player-name-reg').value.trim();
        const email = document.getElementById('player-email').value.trim();

        console.log("🔍 Datos del formulario:", { name, email });

        if (!name || !email) {
            alert('Por favor completa todos los campos');
            return;
        }

        // Verificar que Firebase esté disponible
        if (typeof window.firebaseDb === 'undefined') {
            console.log("❌ Firebase no disponible, usando modo local");
            // Modo local sin Firebase
            this.playerName = name;
            this.playerEmail = email;
            this.currentUser = { uid: 'local_' + Date.now(), email: email };
            this.isLoggedIn = true;

            // Mostrar pantalla de juego
            this.welcomePlayer.textContent = name;
            this.showCatalog();

            alert(`¡Bienvenido ${name}! Modo local activado.`);
            return;
        }

        try {
            console.log("🔍 Iniciando registro de usuario...");
            console.log("🔍 Firebase db disponible:", !!window.firebaseDb);
            
            // Generar un ID único para el usuario basado en el email
            const userId = email.replace(/[^a-zA-Z0-9]/g, '') + '_' + Date.now();
            
            console.log("✅ ID de usuario generado:", userId);

            // Verificar si el usuario ya existe (simplificado para v9)
            // Nota: En v9 necesitaríamos usar query() para consultas complejas
            // Por ahora, intentamos crear directamente

            // Guardar datos del jugador en Firestore usando Firebase v9
            await window.firebaseSetDoc(window.firebaseDoc(window.firebaseDb, 'jugadores', userId), {
                nombre: name,
                email: email,
                simbolo_preferido: 'X',
                fecha_registro: new Date(),
                estadisticas: {
                    victorias: 0,
                    empates: 0,
                    derrotas: 0,
                    partidas_totales: 0
                }
            });

            console.log("✅ Datos guardados en Firestore");

            // Actualizar datos del jugador
            this.playerName = name;
            this.playerEmail = email;
            this.currentUser = { uid: userId, email: email };
            this.isLoggedIn = true;

            // Mostrar pantalla de juego
            this.welcomePlayer.textContent = name;
            this.showCatalog();

            alert(`¡Bienvenido ${name}! Tu cuenta ha sido creada exitosamente.`);

        } catch (error) {
            console.error("❌ Error en registro:", error);
            alert('Error al crear la cuenta: ' + error.message);
        }
    }

    async handleLogin() {
        const email = document.getElementById('login-email').value.trim();

        console.log("🔍 Datos del login:", { email });

        if (!email) {
            alert('Por favor ingresa tu correo electrónico');
            return;
        }

        // Verificar que Firebase esté disponible
        if (typeof window.firebaseDb === 'undefined') {
            console.log("❌ Firebase no disponible, usando modo local");
            // Modo local sin Firebase
            this.playerName = "Jugador";
            this.playerEmail = email;
            this.currentUser = { uid: 'local_' + Date.now(), email: email };
            this.isLoggedIn = true;

            // Mostrar pantalla de juego
            this.welcomePlayer.textContent = this.playerName;
            this.showCatalog();

            alert(`¡Bienvenido! Modo local activado.`);
            return;
        }

        try {
            console.log("🔍 Iniciando login de usuario...");
            console.log("🔍 Firebase db disponible:", !!window.firebaseDb);
            
            // Para simplificar, vamos a usar el email como ID del documento
            const userId = email.replace(/[^a-zA-Z0-9]/g, '') + '_' + Date.now();
            
            // Intentar obtener datos del usuario
            const userDocRef = window.firebaseDoc(window.firebaseDb, 'jugadores', userId);
            const userDoc = await window.firebaseGetDoc(userDocRef);
            
            if (!userDoc.exists()) {
                alert('No existe una cuenta con este correo. Regístrate primero.');
                this.showRegistrationScreen();
                return;
            }

            const userData = userDoc.data();
            console.log("✅ Usuario encontrado:", userData.nombre);

            // Actualizar datos del jugador
            this.playerName = userData.nombre;
            this.playerEmail = userData.email;
            this.currentUser = { uid: userId, email: userData.email };
            this.isLoggedIn = true;

            // Cargar estadísticas
            const stats = userData.estadisticas || {};
            this.stats = {
                wins: stats.victorias || 0,
                ties: stats.empates || 0,
                losses: stats.derrotas || 0
            };

            console.log("✅ Datos del jugador cargados");

            // Mostrar pantalla de juego
            this.welcomePlayer.textContent = this.playerName;
            this.showCatalog();

            alert(`¡Bienvenido de nuevo ${this.playerName}!`);

        } catch (error) {
            console.error("❌ Error en login:", error);
            alert('Error al iniciar sesión: ' + error.message);
        }
    }

    async logout() {
        try {
            this.isLoggedIn = false;
            this.currentUser = null;
            this.playerName = "Jugador";
            this.playerEmail = "";
            this.cleanupOnlineGame();
            this.showRegistrationScreen();
            alert('Sesión cerrada exitosamente');
        } catch (error) {
            console.error("Error al cerrar sesión:", error);
        }
    }

    showSetup() {
        this.catalog.hidden = true;
        this.gameArea.hidden = false;
        this.setupScreen.hidden = false;
        this.gameBoard.hidden = true;
        this.titleEl.textContent = 'Tres en Raya';
    }

    async startGame() {
        // Verificar que el usuario esté logueado
        if (!this.isLoggedIn) {
            alert('Debes iniciar sesión para jugar');
            this.showLoginScreen();
            return;
        }

        const nameInput = document.getElementById('player-name');
        const symbolRadios = document.querySelectorAll('input[name="symbol"]');
        const modeRadios = document.querySelectorAll('input[name="mode"]');
        const difficultySelect = document.getElementById('difficulty');

        // Usar el nombre del usuario logueado
        this.playerName = this.playerName || "Jugador";
        this.playerSymbol = [...symbolRadios].find(r => r.checked).value;
        this.cpuSymbol = this.playerSymbol === "X" ? "O" : "X";
        this.mode = [...modeRadios].find(r => r.checked).value;
        this.difficulty = difficultySelect.value;

        console.log("🎮 Iniciando juego para:", this.playerName);

        if (this.mode === 'online') {
            await this.createOnlineGame();
        } else {
            await this.startLocalGame();
        }
    }

    async startLocalGame() {
        // Inicializar juego local
        this.currentPlayer = this.playerSymbol;
        this.board = Array(9).fill("");
        this.movements = [];
        this.startTime = Date.now();
        this.isOnlineGame = false;
        
        // Renderizar tablero
        this.setupScreen.hidden = true;
        this.gameBoard.hidden = false;
        
        // Crear celdas si no existen
        if (this.cells.length === 0) {
            this.cells = Array.from(document.querySelectorAll('#game-tres-en-raya .cell'));
            this.cells.forEach((cell, idx) => {
                cell.addEventListener('click', () => this.handleCellClick(idx));
            });
        }

        this.render();
        this.updateStatus();
        await this.loadPlayerStats();
        this.updateStats();
    }

    async createOnlineGame() {
        try {
            // Crear nuevo juego en línea
            const gameData = {
                host: this.playerName,
                hostSymbol: this.playerSymbol,
                guest: null,
                guestSymbol: this.playerSymbol === "X" ? "O" : "X",
                board: Array(9).fill(""),
                currentPlayer: "X",
                status: "waiting",
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                movements: []
            };

            const docRef = await db.collection('onlineGames').add(gameData);
            this.gameId = docRef.id;
            this.isHost = true;
            this.isOnlineGame = true;
            this.gameRef = docRef;

            // Generar enlace para compartir
            const shareLink = `${window.location.origin}${window.location.pathname}?gameId=${this.gameId}`;
            
            // Mostrar enlace para compartir
            this.showShareLink(shareLink);

            // Escuchar cambios en el juego
            this.listenToGameChanges();

        } catch (error) {
            console.error('Error creando juego en línea:', error);
            alert('Error creando el juego en línea. Intenta de nuevo.');
        }
    }

    async joinOnlineGame(gameId, gameData) {
        try {
            this.gameId = gameId;
            this.isHost = false;
            this.isOnlineGame = true;
            this.playerSymbol = gameData.guestSymbol;
            this.cpuSymbol = gameData.hostSymbol;
            this.opponentName = gameData.host;
            this.gameRef = db.collection('onlineGames').doc(gameId);

            // Actualizar el juego con el jugador invitado
            await this.gameRef.update({
                guest: this.playerName,
                status: 'active'
            });

            // Inicializar juego
            this.board = gameData.board;
            this.currentPlayer = gameData.currentPlayer;
            this.movements = gameData.movements || [];
            this.startTime = Date.now();

            // Mostrar tablero
            this.setupScreen.hidden = true;
            this.gameBoard.hidden = false;
            
            // Crear celdas si no existen
            if (this.cells.length === 0) {
                this.cells = Array.from(document.querySelectorAll('#game-tres-en-raya .cell'));
                this.cells.forEach((cell, idx) => {
                    cell.addEventListener('click', () => this.handleCellClick(idx));
                });
            }

            this.render();
            this.updateStatus();
            this.listenToGameChanges();

        } catch (error) {
            console.error('Error uniéndose al juego:', error);
            alert('Error uniéndose al juego. Intenta de nuevo.');
        }
    }

    async reconnectToGame(gameId, gameData) {
        // Implementar reconexión a juego existente
        this.gameId = gameId;
        this.isOnlineGame = true;
        this.gameRef = db.collection('onlineGames').doc(gameId);
        
        // Determinar si es host o invitado
        this.isHost = gameData.host === this.playerName;
        this.playerSymbol = this.isHost ? gameData.hostSymbol : gameData.guestSymbol;
        this.cpuSymbol = this.playerSymbol === "X" ? "O" : "X";
        this.opponentName = this.isHost ? gameData.guest : gameData.host;

        // Restaurar estado del juego
        this.board = gameData.board;
        this.currentPlayer = gameData.currentPlayer;
        this.movements = gameData.movements || [];

        // Mostrar tablero
        this.setupScreen.hidden = true;
        this.gameBoard.hidden = false;
        
        // Crear celdas si no existen
        if (this.cells.length === 0) {
            this.cells = Array.from(document.querySelectorAll('#game-tres-en-raya .cell'));
            this.cells.forEach((cell, idx) => {
                cell.addEventListener('click', () => this.handleCellClick(idx));
            });
        }

        this.render();
        this.updateStatus();
        this.listenToGameChanges();
    }

    showShareLink(link) {
        const shareDiv = document.createElement('div');
        shareDiv.className = 'share-link-container';
        shareDiv.innerHTML = `
            <div class="share-link">
                <h3>🎮 Juego Creado!</h3>
                <p>Comparte este enlace con tu amigo:</p>
                <div class="link-container">
                    <input type="text" value="${link}" readonly id="share-link-input">
                    <button onclick="copyToClipboard('${link}')" class="copy-btn">📋 Copiar</button>
                </div>
                <p class="waiting-text">⏳ Esperando a que se una tu oponente...</p>
                <button onclick="this.parentElement.remove()" class="close-btn">✕</button>
            </div>
        `;
        
        document.body.appendChild(shareDiv);
    }

    listenToGameChanges() {
        if (!this.gameRef) return;

        this.gameRef.onSnapshot((doc) => {
            if (doc.exists) {
                const gameData = doc.data();
                this.handleGameUpdate(gameData);
            }
        });
    }

    handleGameUpdate(gameData) {
        if (gameData.status === 'active' && !this.opponentName) {
            // Oponente se unió
            this.opponentName = this.isHost ? gameData.guest : gameData.host;
            this.board = gameData.board;
            this.currentPlayer = gameData.currentPlayer;
            this.movements = gameData.movements || [];
            
            // Ocultar enlace de compartir
            const shareContainer = document.querySelector('.share-link-container');
            if (shareContainer) {
                shareContainer.remove();
            }
            
            // Mostrar tablero
            this.setupScreen.hidden = true;
            this.gameBoard.hidden = false;
            
            // Crear celdas si no existen
            if (this.cells.length === 0) {
                this.cells = Array.from(document.querySelectorAll('#game-tres-en-raya .cell'));
                this.cells.forEach((cell, idx) => {
                    cell.addEventListener('click', () => this.handleCellClick(idx));
                });
            }

            this.render();
            this.updateStatus();
        } else if (gameData.status === 'active') {
            // Actualizar estado del juego
            this.board = gameData.board;
            this.currentPlayer = gameData.currentPlayer;
            this.movements = gameData.movements || [];
            
            this.render();
            this.updateStatus();
        } else if (gameData.status === 'finished') {
            // Juego terminado
            this.endOnlineGame(gameData.winner, gameData.result);
        }
    }

    async handleCellClick(index) {
        if (this.board[index] !== "" || this.isGameOver()) return;
        
        // En juego en línea, solo permitir movimientos en tu turno
        if (this.isOnlineGame && this.currentPlayer !== this.playerSymbol) {
            return;
        }

        // Registrar movimiento
        this.board[index] = this.currentPlayer;
        const move = {
            index,
            player: this.currentPlayer,
            timestamp: new Date().toISOString(),
            playerName: this.currentPlayer === this.playerSymbol ? this.playerName : 
                       (this.mode === 'cpu' ? 'CPU' : (this.isOnlineGame ? this.opponentName : 'Jugador 2'))
        };
        this.movements.push(move);

        // Guardar movimiento en Firebase
        await this.saveMoveToFirebase(move);

        if (this.isOnlineGame) {
            // Actualizar en Firebase
            await this.updateOnlineGame();
        } else {
            this.render();
        }

        if (this.checkWinner()) {
            const winnerName = this.currentPlayer === this.playerSymbol ? this.playerName : 
                             (this.mode === 'cpu' ? 'CPU' : (this.isOnlineGame ? this.opponentName : 'Jugador 2'));
            this.endGame(`${winnerName} gana!`, winnerName);
            return;
        }

        if (this.isBoardFull()) {
            this.endGame("Empate!", "Empate");
            return;
        }

        // Cambiar turno
        this.currentPlayer = this.currentPlayer === "X" ? "O" : "X";
        
        if (!this.isOnlineGame) {
            this.updateStatus();
            
            // Si es turno de la CPU
            if (this.mode === "cpu" && this.currentPlayer === this.cpuSymbol) {
                setTimeout(() => this.cpuMove(), 600);
            }
        }
    }

    async updateOnlineGame() {
        try {
            const gameData = {
                board: this.board,
                currentPlayer: this.currentPlayer,
                movements: this.movements,
                lastMove: {
                    index: this.movements[this.movements.length - 1].index,
                    player: this.currentPlayer,
                    timestamp: new Date().toISOString()
                }
            };

            await this.gameRef.update(gameData);
        } catch (error) {
            console.error('Error actualizando juego en línea:', error);
        }
    }

    async saveMoveToFirebase(move) {
        try {
            if (!this.currentUser || typeof window.firebaseDb === 'undefined') return;

            // Guardar movimiento en la colección de movimientos usando Firebase v9
            await window.firebaseAddDoc(window.firebaseCollection(window.firebaseDb, 'movimientos'), {
                userId: this.currentUser.uid,
                playerName: move.playerName,
                gameId: this.gameId || 'local',
                move: {
                    index: move.index,
                    player: move.player,
                    timestamp: move.timestamp
                },
                gameMode: this.mode,
                difficulty: this.difficulty,
                boardState: [...this.board],
                moveNumber: this.movements.length
            });

            console.log("✅ Movimiento guardado en Firebase:", move);
        } catch (error) {
            console.error("❌ Error guardando movimiento:", error);
        }
    }

    async endOnlineGame(winner, result) {
        try {
            await this.gameRef.update({
                status: 'finished',
                winner: winner,
                result: result,
                finishedAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            // Actualizar estadísticas
            if (result.includes("gana")) {
                if (result.includes(this.playerName)) {
                    this.stats.wins++;
                    await this.updateStatsInFirebase(1, 0, 0);
                } else {
                    this.stats.losses++;
                    await this.updateStatsInFirebase(0, 0, 1);
                }
            } else if (result.includes("Empate")) {
                this.stats.ties++;
                await this.updateStatsInFirebase(0, 1, 0);
            }

            this.updateStats();
            alert(result);
        } catch (error) {
            console.error('Error terminando juego en línea:', error);
        }
    }

    async registerPlayer(name, symbol) {
        try {
            console.log("🔍 Intentando registrar jugador:", name, "con símbolo:", symbol);
            console.log("🔍 Firebase db disponible:", !!db);
            
            const docRef = db.collection('jugadores').doc(name);
            console.log("🔍 Referencia del documento creada:", docRef.path);
            
            const doc = await docRef.get();
            console.log("🔍 Documento existe:", doc.exists);
            
            if (!doc.exists) {
                console.log("🔍 Creando nuevo jugador...");
                await docRef.set({
                    nombre: name,
                    simbolo_preferido: symbol,
                    fecha_registro: firebase.firestore.FieldValue.serverTimestamp(),
                    estadisticas: {
                        victorias: 0,
                        empates: 0,
                        derrotas: 0,
                        partidas_totales: 0
                    }
                });
                console.log("✅ Jugador registrado exitosamente:", name);
            } else {
                console.log("ℹ️ Jugador ya existe:", name);
            }
        } catch (error) {
            console.error("❌ Error registrando jugador:", error);
            console.error("❌ Detalles del error:", error.message);
            console.error("❌ Código del error:", error.code);
        }
    }

    async loadPlayerStats() {
        try {
            const docRef = db.collection('jugadores').doc(this.playerName);
            const doc = await docRef.get();
            if (doc.exists) {
                const data = doc.data();
                const stats = data.estadisticas || {};
                this.stats = {
                    wins: stats.victorias || 0,
                    ties: stats.empates || 0,
                    losses: stats.derrotas || 0
                };
            }
        } catch (error) {
            console.error("Error cargando estadísticas:", error);
        }
    }

    async updateStatsInFirebase(win = 0, tie = 0, loss = 0) {
        try {
            if (!this.currentUser || typeof window.firebaseDb === 'undefined') return;
            
            const docRef = window.firebaseDoc(window.firebaseDb, 'jugadores', this.currentUser.uid);
            await window.firebaseUpdateDoc(docRef, {
                'estadisticas.victorias': window.firebaseIncrement(win),
                'estadisticas.empates': window.firebaseIncrement(tie),
                'estadisticas.derrotas': window.firebaseIncrement(loss),
                'estadisticas.partidas_totales': window.firebaseIncrement(win + tie + loss)
            });
            console.log("✅ Estadísticas actualizadas en Firebase");
        } catch (error) {
            console.error("❌ Error actualizando estadísticas:", error);
        }
    }

    async logGame(ganador) {
        try {
            const duracion = (Date.now() - this.startTime) / 1000;
            await db.collection('partidas').add({
                jugador1: this.playerName,
                jugador2: this.mode === "2p" ? "Jugador 2" : (this.isOnlineGame ? this.opponentName : "CPU"),
                ganador: ganador,
                movimientos: this.movements,
                duracion_segundos: duracion,
                dificultad: this.mode === "cpu" ? this.difficulty : null,
                modo: this.mode,
                fecha: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            console.error("Error registrando partida:", error);
        }
    }

    cpuMove() {
        if (this.isGameOver()) return;

        let move;
        switch (this.difficulty) {
            case "easy":
                move = this.getRandomMove();
                break;
            case "medium":
                move = this.getMediumMove();
                break;
            case "hard":
                move = this.getBestMove();
                break;
            default:
                move = this.getRandomMove();
        }

        if (move !== -1) {
            this.handleCellClick(move);
        }
    }

    getRandomMove() {
        const emptyCells = this.board.map((cell, idx) => cell === "" ? idx : -1).filter(idx => idx !== -1);
        return emptyCells.length ? emptyCells[Math.floor(Math.random() * emptyCells.length)] : -1;
    }

    getMediumMove() {
        // Intentar ganar
        for (let i = 0; i < 9; i++) {
            if (this.board[i] === "") {
                this.board[i] = this.cpuSymbol;
                if (this.checkWinnerSimulated(this.cpuSymbol)) {
                    this.board[i] = "";
                    return i;
                }
                this.board[i] = "";
            }
        }

        // Bloquear jugador
        for (let i = 0; i < 9; i++) {
            if (this.board[i] === "") {
                this.board[i] = this.playerSymbol;
                if (this.checkWinnerSimulated(this.playerSymbol)) {
                    this.board[i] = "";
                    return i;
                }
                this.board[i] = "";
            }
        }

        // Movimiento aleatorio
        return this.getRandomMove();
    }

    getBestMove() {
        let bestScore = -Infinity;
        let bestMove = -1;

        for (let i = 0; i < 9; i++) {
            if (this.board[i] === "") {
                this.board[i] = this.cpuSymbol;
                let score = this.minimax(false, 0);
                this.board[i] = "";
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = i;
                }
            }
        }

        return bestMove;
    }

    minimax(isMaximizing, depth) {
        if (this.checkWinnerSimulated(this.cpuSymbol)) return 10 - depth;
        if (this.checkWinnerSimulated(this.playerSymbol)) return depth - 10;
        if (this.isBoardFull()) return 0;

        if (isMaximizing) {
            let bestScore = -Infinity;
            for (let i = 0; i < 9; i++) {
                if (this.board[i] === "") {
                    this.board[i] = this.cpuSymbol;
                    let score = this.minimax(false, depth + 1);
                    this.board[i] = "";
                    bestScore = Math.max(score, bestScore);
                }
            }
            return bestScore;
        } else {
            let bestScore = Infinity;
            for (let i = 0; i < 9; i++) {
                if (this.board[i] === "") {
                    this.board[i] = this.playerSymbol;
                    let score = this.minimax(true, depth + 1);
                    this.board[i] = "";
                    bestScore = Math.min(score, bestScore);
                }
            }
            return bestScore;
        }
    }

    checkWinnerSimulated(symbol) {
        return this.winningCombos.some(combo => 
            combo.every(index => this.board[index] === symbol)
        );
    }

    checkWinner() {
        const winnerCombo = this.winningCombos.find(combo => {
            const [a,b,c] = combo;
            return this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c];
        });

        if (winnerCombo) {
            winnerCombo.forEach(idx => {
                this.cells[idx].classList.add('win');
            });
            return true;
        }
        return false;
    }

    isBoardFull() {
        return this.board.every(cell => cell !== "");
    }

    isGameOver() {
        return this.checkWinner() || this.isBoardFull();
    }

    render() {
        this.cells.forEach((cell, idx) => {
            cell.textContent = this.board[idx];
            cell.style.color = this.board[idx] === "X" ? "#007aff" : "#ff3b30";
            cell.disabled = this.board[idx] !== "" || this.isGameOver();
            if (!this.isGameOver()) {
                cell.classList.remove('win');
            }
        });
    }

    updateStatus() {
        if (this.isGameOver()) {
            this.statusEl.textContent = "Juego terminado";
            return;
        }

        let statusText;
        if (this.isOnlineGame) {
            const currentPlayerName = this.currentPlayer === this.playerSymbol ? this.playerName : this.opponentName;
            statusText = `Turno de ${currentPlayerName} (${this.currentPlayer})`;
        } else if (this.mode === "2p") {
            const currentPlayerName = this.currentPlayer === this.playerSymbol ? this.playerName : "Jugador 2";
            statusText = `Turno de ${currentPlayerName} (${this.currentPlayer})`;
        } else {
            statusText = this.currentPlayer === this.playerSymbol ? 
                `Tu turno (${this.currentPlayer})` : 
                `Turno de CPU (${this.currentPlayer})`;
        }

        this.statusEl.textContent = statusText;
    }

    async endGame(message, ganador) {
        // Actualizar estadísticas locales
        if (message.includes("gana")) {
            if (message.includes(this.playerName)) {
                this.stats.wins++;
                // ✅ GUARDAR RESULTADO EN FIREBASE
                await this.saveGameResult('win');
            } else {
                this.stats.losses++;
                // ✅ GUARDAR RESULTADO EN FIREBASE
                await this.saveGameResult('loss');
            }
        } else if (message.includes("Empate")) {
            this.stats.ties++;
            // ✅ GUARDAR RESULTADO EN FIREBASE
            await this.saveGameResult('draw');
        }

        // Registrar partida completa en Firebase
        await this.saveGameToFirebase(ganador, message);

        this.updateStats();
        this.updateStatus();
        alert(message);
    }

    async saveGameToFirebase(ganador, resultado) {
        try {
            if (!this.currentUser || typeof window.firebaseDb === 'undefined') return;

            const duracion = (Date.now() - this.startTime) / 1000;
            
            // Guardar partida completa usando Firebase v9
            await window.firebaseAddDoc(window.firebaseCollection(window.firebaseDb, 'partidas'), {
                userId: this.currentUser.uid,
                playerName: this.playerName,
                playerEmail: this.playerEmail,
                gameId: this.gameId || 'local',
                ganador: ganador,
                resultado: resultado,
                movimientos: this.movements,
                duracion_segundos: duracion,
                dificultad: this.mode === "cpu" ? this.difficulty : null,
                modo: this.mode,
                boardFinal: [...this.board],
                totalMovimientos: this.movements.length,
                fecha: new Date(),
                isOnlineGame: this.isOnlineGame,
                opponentName: this.opponentName || (this.mode === 'cpu' ? 'CPU' : 'Jugador 2')
            });

            console.log("✅ Partida guardada en Firebase:", {
                ganador,
                resultado,
                movimientos: this.movements.length
            });
        } catch (error) {
            console.error("❌ Error guardando partida:", error);
        }
    }

    updateStats() {
        this.statsEl.textContent = `Estadísticas: ${this.stats.wins}V | ${this.stats.ties}E | ${this.stats.losses}D`;
    }

    resetGame() {
        this.board = Array(9).fill("");
        this.currentPlayer = this.playerSymbol;
        this.movements = [];
        this.render();
        this.updateStatus();
    }

    cleanupOnlineGame() {
        if (this.gameRef && this.isHost) {
            // Limpiar juego en línea si es el host
            this.gameRef.delete().catch(console.error);
        }
        this.gameRef = null;
        this.gameId = null;
        this.isOnlineGame = false;
        this.opponentName = null;
    }
}

// Función global para copiar enlace
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        alert('¡Enlace copiado al portapapeles!');
    }).catch(() => {
        // Fallback para navegadores más antiguos
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        alert('¡Enlace copiado al portapapeles!');
    });
}

// Función para esperar a que Firebase esté listo
function waitForFirebase() {
    return new Promise((resolve, reject) => {
        let attempts = 0;
        const maxAttempts = 50; // 5 segundos máximo
        
        const checkFirebase = () => {
            attempts++;
            console.log(`⏳ Intento ${attempts}/${maxAttempts} - Verificando Firebase...`);
            
            if (typeof window.firebaseDb !== 'undefined') {
                console.log("✅ Firebase v9 está listo");
                resolve();
            } else if (attempts >= maxAttempts) {
                console.error("❌ Firebase no se cargó después de 5 segundos");
                reject(new Error("Firebase no se pudo cargar"));
            } else {
                console.log("⏳ Esperando a que Firebase se cargue...");
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    });
}

// Iniciar juego cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', async () => {
    console.log("🚀 Página cargada, iniciando...");
    
    try {
        // Esperar a que Firebase esté completamente cargado
        console.log("⏳ Esperando Firebase...");
        await waitForFirebase();
        console.log("✅ Firebase cargado correctamente");
    } catch (error) {
        console.warn("⚠️ Firebase no se pudo cargar, continuando en modo local:", error.message);
    }
    
    console.log("🚀 Inicializando juego...");
    
    // Botón del menú principal
    const launchBtn = document.getElementById('launch-game');
    
    if (launchBtn) {
        launchBtn.addEventListener('click', () => {
            console.log("🔍 Botón 'Iniciar Juego' clickeado");
            
            // Ocultar menú principal
            document.getElementById('catalog').hidden = true;
            
            // Mostrar el área del juego (formulario)
            document.getElementById('game-area').hidden = false;
        });
    } else {
        console.error("❌ No se encontró el botón 'launch-game'");
    }
    
    // Inicializar el juego
    try {
        new TicTacToeGame();
        console.log("✅ Juego inicializado correctamente");
    } catch (error) {
        console.error("❌ Error inicializando el juego:", error);
    }
});
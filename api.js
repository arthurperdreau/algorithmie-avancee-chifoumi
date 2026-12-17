'use strict';

// Envoie une requête HTTP authentifiée et retourne la réponse JSON.

async function apiRequest(baseUrl, route, token, options = {}) {
    const response = await fetch(baseUrl + route, {
        ...options,
        headers: {
            // Format attendu de la réponse et authentification du joueur.
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
            // Indique le format JSON si la requête contient un corps.
            ...(options.body ? {'Content-Type': 'application/json'} : {}),
            ...(options.headers || {})
        }
    });
    // Décode le corps de la réponse.
    const payload = await response.json();

    // fetch ne déclenche pas automatiquement d'exception pour les erreurs HTTP.
    // Conserve le statut HTTP pour permettre au bot de distinguer les erreurs.
    if (!response.ok) {
        const error = new Error(payload.error || `HTTP ${response.status}`);
        error.status = response.status;
        throw error;
    }

    return payload;
}

// Récupère les informations de la manche en cours.
async function getCurrentRound(baseUrl, token) {
    const payload = await apiRequest(baseUrl, '/rounds/current', token);
    return payload.round;
}

// Récupère tous les signes passés du boss, du plus ancien au plus récent.
async function getBossHistory(baseUrl, token) {
    const payload = await apiRequest(baseUrl, '/matches', token);
    const signes = [];
    let derniereManche = null;

    // /matches contient une ligne par participant : on garde un seul signe par manche.
    for (const match of payload.matches) {
        if (match.round_id !== derniereManche) {
            signes.push(match.boss_sign);
            derniereManche = match.round_id;
        }
    }
    return signes;
}

// Transmet le signe choisi au serveur pour la manche en cours.
async function submitSign(baseUrl, token, sign) {
    return apiRequest(baseUrl, '/rounds/current/actions', token, {
        method: 'POST',
        body: JSON.stringify({sign})
    });
}

module.exports = {apiRequest, getCurrentRound, getBossHistory, submitSign};

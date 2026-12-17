'use strict';

// Signes reconnus par l'API.

const SIGNS = ['rock', 'paper', 'scissors'];
const BEATS = {rock: 'scissors', paper: 'rock', scissors: 'paper'};

// Statistiques : nombre minimum d'observations, et fréquence à dépasser pour s'y fier.
const MIN_OBSERVATIONS = 10;
const SEUIL = 0.75;

// lastSign : dernier signe accepté depuis le lancement du bot, ou null.
// Retourne le signe à jouer pour la manche en cours.
function chooseSign(lastSign, BossLastSign, historique = []) {
    let signesPossibleAJouer= signePossible(lastSign); //->[ élément1, élément2 ]

    let signeProbable = signeProbableDuBoss(BossLastSign, historique);
    for (let i = 0; i < signesPossibleAJouer.length; i++) {
        if (signeProbable !== null && BEATS[signesPossibleAJouer[i]] === signeProbable) {
            return signesPossibleAJouer[i];
        }
    }

    return choixsigne(signesPossibleAJouer, BossLastSign) ;
}

function signePossible(lastSign) {
    let signesPossibles = [];
    for (let i = 0; i < SIGNS.length; i++) {
        if (SIGNS[i] !== lastSign) {
            signesPossibles.push(SIGNS[i]);
        }
    }
    return signesPossibles;
}

function choixsigne(signes, BossLastSign) {
    for (let i = 0; i < signes.length; i++) {
        if(signes[i]=== BEATS[BossLastSign]) {
            return signes[i];
        }
    }
    // Aucune donnée sur le boss : on commence par paper, si c'est autorisé.
    if (!BossLastSign && signes.includes('paper')) {
        return 'paper';
    }
    return signes[0];
}

function signeProbableDuBoss(BossLastSign, historique) {
    let compteurs = {rock: 0, paper: 0, scissors: 0};
    let total = 0;
    for (let i = 1; i < historique.length; i++) {
        if (historique[i - 1] === BossLastSign) {
            compteurs[historique[i]]++;
            total++;
        }
    }

    for (let i = 0; i < SIGNS.length; i++) {
        if (total >= MIN_OBSERVATIONS && compteurs[SIGNS[i]] / total > SEUIL) {
            return SIGNS[i];
        }
    }
    return null;
}

module.exports = {SIGNS, chooseSign};

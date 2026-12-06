import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Conditions de service',
  description: 'Conditions de service CardSocial : paiement, délais, garanties, remboursements et risques liés aux plateformes.',
  alternates: { canonical: '/conditions' },
};

const SECTIONS = [
  {
    t: '1. Service',
    p: 'CardSocial propose des services de visibilité (abonnés, vues, likes, commentaires) pour des comptes et publications publics. Les résultats dépendent du service choisi et des fournisseurs partenaires.',
  },
  {
    t: '2. Paiement',
    p: 'Le paiement s’effectue par Orange Money ou MTN MoMo, au montant exact affiché. Chaque commande doit être accompagnée de la capture du paiement et de la référence SMS. Une même référence ou une même capture ne peut servir qu’une seule fois. Une commande n’est lancée qu’après vérification du paiement.',
  },
  {
    t: '3. Délais et suivi',
    p: 'Les délais indiqués sont des estimations qui démarrent après validation du paiement. Chaque commande reçoit un code de suivi (CS-XXXXXXXX) permettant de consulter son avancement.',
  },
  {
    t: '4. Garanties',
    p: 'La gamme Standard bénéficie d’un remplacement des pertes pendant 30 jours selon le service. La gamme Économique n’offre aucune garantie de rétention. La gamme Premium propose une livraison progressive. Les garanties sont assurées dans la limite de ce que permet le fournisseur du service.',
  },
  {
    t: '5. Remboursements',
    p: 'Si une commande ne peut pas être livrée, contactez-nous avec votre code de suivi : nous relançons la commande ou procédons à un remboursement selon la situation. Aucun remboursement n’est dû lorsque le lien fourni est invalide, privé ou supprimé, ou lorsque le compte est modifié pendant la livraison.',
  },
  {
    t: '6. Risques liés aux plateformes',
    p: 'Les conditions d’utilisation de TikTok, Instagram, Facebook et YouTube n’autorisent pas l’achat d’engagement. Un risque de sanction de votre compte existe. En commandant, vous reconnaissez et acceptez ce risque. Nous ne demandons jamais de mot de passe.',
  },
  {
    t: '7. Données personnelles',
    p: 'Nous conservons uniquement les informations nécessaires au traitement de votre commande : lien fourni, capture de paiement, référence de transaction et, si vous le souhaitez, votre numéro WhatsApp. Ces données ne sont pas revendues.',
  },
];

export default function ConditionsPage() {
  return (
    <section className="container-x py-14 lg:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">Informations légales</p>
        <h1 className="section-title mt-3">Conditions de service</h1>
        <div className="mt-10 space-y-8">
          {SECTIONS.map((s) => (
            <div key={s.t}>
              <h2 className="text-xl font-bold text-white">{s.t}</h2>
              <p className="mt-2 leading-relaxed text-zinc-400">{s.p}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

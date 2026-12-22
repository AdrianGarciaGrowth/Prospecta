'use strict';
// Independent modules: a problem in search or research must never disable the studio.
function bootModule(name,fn){try{fn()}catch(e){console.error('Prospectium / '+name,e);}}
bootModule('estudio',studioSetup);
bootModule('IA',aiStudioSetup);
bootModule('propuestas',proposalSetup);
bootModule('búsqueda',modeSetup);
bootModule('marca',brandSetup);
bootModule('copias',backupSetup);
bootModule('contacto',outreachSetup);


bootModule('geografía',geographySetup);

bootModule('reputación',reviewsSetup);

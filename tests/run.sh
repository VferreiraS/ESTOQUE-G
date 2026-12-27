#!/usr/bin/env bash
# Roda os testes do Stok com servidor local e emulador do Firebase.
# Uso: bash tests/run.sh            (todos)
#      bash tests/run.sh cloud_test (um só)
set -u
cd "$(dirname "$0")/.."
python3 -m http.server 8000 >/dev/null 2>&1 & P1=$!

npx -y firebase-tools@latest emulators:start --only auth,firestore --project gen-lang-client-0167474823 >/tmp/stok-emu.log 2>&1 & P3=$!
for i in $(seq 1 120); do curl -s localhost:8080 >/dev/null && curl -s localhost:9099 >/dev/null && break; sleep 2; done
fail=0
for t in ${@:-cloud_test social_test theme_sound_test team_link_test team_join_test recover_test login_matrix_test pc_account_test regestor_test reply_test auxpersist_test cartazes_test encerrada_test intro_test seguranca_test sw_test v90_test som_test som_ios_test colar_plano_test conferencia_test pc_dados_test v101_test v102_test v103_test v105_test chat_melhorias_test v107_test v108_test v109_test v110_test v111_test v112_test v117_test v118_test v120_test v121_test v122_test v123_test v124_test v126_test v127_test v128_test v129_test v130_test v131_test v132_test v133_test v134_test v135_test rules_v136_test v136_test v137_test v138_test v139_test v140_test v141_test coletor_test demandas_test v144_msg_test v145_test v147_perfil_test v147_email_test v148_test v149_chat_teclado_test v153_msg_test v154_titulo_test v155_arquivos_test v156_test v157_test v158_test v158_vida_test v159_logo_test v160_test v161_mouse_test v162_test v163_test v164_test v165_a_test v165_b_test v165_c_test v165_d_test v165_e_test v166_nome_test v167_chat_movel_test v168_nuvem_uid_test v168_audit_test v169_chat_test v170_chat_tela_cheia_test v172_inicio_basico_test v173_topo_test v174_vermelho_test v175_test v177_test v179_divergencia_test v180_test v181_temp_test v182_bloqueio_test v185_test push_worker_test relatorio_email_gs_test v188_test v191_test v193_test push_worker_v193_test v194_test v195_test v196_test v198_test v199_test v200_test v201_test}; do
  echo "== $t"; out=$(timeout 400 node "tests/$t.js" 2>&1); echo "$out" | grep -E "PASS|FAIL|errors|Error"
  echo "$out" | grep -qE "FAIL|Error" && fail=1
done
kill $P1 $P3 2>/dev/null; pkill -f cloud-firestore-emulator 2>/dev/null
exit $fail

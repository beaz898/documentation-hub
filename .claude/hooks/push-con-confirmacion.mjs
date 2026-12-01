// HOOK DE CLAUDE CODE (PreToolUse, herramientas Bash y PowerShell), 01/12/2026, pedido por el arquitecto. SE PUEDE BORRAR (este
// fichero y su entrada en .claude/settings.json) sin que nada más del proyecto cambie: no toca el producto, sólo cómo trabaja Claude
// Code aquí.
//
// PARA QUÉ: un push a main despliega a producción, y la barrera («no hay push sin la frase literal del director») no puede ser
// disciplina. La regla «ask» de los permisos NO basta: con el modo automático activo, «git push --dry-run» se ejecutó tres veces sin
// ventana (01/12), también después de quitar «git *» y «git push *» de los permitidos. Un hook corre en cualquier modo.
// QUÉ HACE: si la orden contiene un «git … push» (con o sin opciones entre «git» y «push», como «git -C ruta push»), devuelve la
// decisión «ask»: Claude Code tiene que preguntarle al usuario. Todo lo demás pasa sin mirar.
let entrada = '';
process.stdin.on('data', d => { entrada += d; });
process.stdin.on('end', () => {
  let orden = '';
  try { orden = JSON.parse(entrada)?.tool_input?.command ?? ''; } catch { process.exit(0); }
  if (/\bgit(?:\.exe)?\b(?:\s+(?:-C\s+(?:"[^"]*"|'[^']*'|\S+)|-c\s+\S+|--?[\w-]+(?:=\S+)?))*\s+push\b/.test(orden)) {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: 'git push despliega a producción: sólo con la frase literal del director (.claude/hooks/push-con-confirmacion.mjs).',
      },
    }));
  }
  process.exit(0);
});

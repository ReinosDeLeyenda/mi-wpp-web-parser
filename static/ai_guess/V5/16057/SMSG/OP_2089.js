window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2089", {
  opcode: "OP_2089",
  guessedName: "SMSG_SPELL_DELAYED",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0); if (!guid) return null;
    const delayMs = guid.offset + 4 <= bytes.length ? readU32(bytes, guid.offset) : 0;
    return {
      title: "SMSG_SPELL_DELAYED [2089 / 0x0829] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Caster GUID", guid.formatted],
        ["Delay (ms)", `${delayMs}`]
      ]
    };
  }
});
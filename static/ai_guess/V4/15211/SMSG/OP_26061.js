window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_26061", {
  opcode: "OP_26061",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const trainer = readFullGuid(bytes, 0);
    const spellId = readU32(bytes, 8);
    const cost = readU32(bytes, 32);
    return {
      title: "SMSG_TRAINER_SPELL_DETAIL [26061 / 0x65CD] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Trainer GUID", trainer.formatted],
        ["Spell ID", `${spellId}`],
        ["Cost (Copper)", `${cost}`]
      ]
    };
  }
});
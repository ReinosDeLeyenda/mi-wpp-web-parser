window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3487", {
  opcode: "OP_3487",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const trainer = readFullGuid(bytes, 0);
    const trainerType = readU32(bytes, 8);
    const spellId = readU32(bytes, 12);
    const reqLevel = bytes[bytes.length - 1];
    return {
      title: "SMSG_TRAINER_ENTRY [3487 / 0x0D9F] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Trainer GUID", trainer.formatted],
        ["Trainer Type", `${trainerType}`],
        ["Spell ID", `${spellId}`],
        ["Required Level", `${reqLevel}`]
      ]
    };
  }
});
window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_27977", {
  opcode: "OP_27977",
  parse(bytes) {
    if (bytes.length < 13) return null;
    const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const trainer = readFullGuid(bytes, 0);
    const spellId = readU32(bytes, 8);
    const unk = bytes[12];
    return {
      title: "CMSG_TRAINER_BUY_SPELL [27977 / 0x6D49] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Trainer GUID", trainer.formatted],
        ["Spell ID", `${spellId}`],
        ["Flags / Index", `${unk}`]
      ]
    };
  }
});
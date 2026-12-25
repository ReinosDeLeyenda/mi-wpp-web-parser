window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3249", {
  opcode: "OP_3249",
  parse(bytes) {
    if (bytes.length < 7) return null;
    const { readU16, readU32 } = window.WPP_AI_GUESS.helpers;
    const count = readU16(bytes, 1);
    const firstSpell = readU32(bytes, 3);
    return {
      title: "SMSG_SEND_KNOWN_SPELLS [3249 / 0x0CB1] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags (Uint8)", `${bytes[0]}`],
        ["Spell Count", `${count}`],
        ["First Spell ID", `${firstSpell}`]
      ]
    };
  }
});
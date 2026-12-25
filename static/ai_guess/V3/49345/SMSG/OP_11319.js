window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11319", {
  opcode: "OP_11319",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    if (bytes.length < 10) return null;
    const modCount = readU32(bytes, 0);
    return {
      title: "SMSG_SET_FLAT_SPELL_MODIFIER [11319 / 0x2C37] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Modifier Groups Count", `${modCount}`],
        ["Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});

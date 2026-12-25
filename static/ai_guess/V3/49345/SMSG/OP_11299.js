window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11299", {
  opcode: "OP_11299",
  parse(bytes) {
    if (bytes.length < 11) return null;
    const { readU16, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const target = readSmartGuid(bytes, 0);
    return {
      title: "SMSG_SPELL_DISPEL_NOTIFY [11299 / 0x2C23] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["TargetGUID", target ? target.formatted : "Unknown"],
        ["Flags / Count", `${readU16(bytes, 9)}`]
      ]
    };
  }
});
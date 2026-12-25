window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12819", {
  opcode: "OP_12819",
  guessedName: "CMSG_SET_SELECTION",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const flags = readU32(bytes, 0);
    const guidHex = Array.from(bytes.slice(4)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "CMSG_SET_SELECTION [12819 / 0x3213] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Selection Flags", `${flags}`],
        ["Packed 128-bit Target GUID", guidHex]
      ]
    };
  }
});
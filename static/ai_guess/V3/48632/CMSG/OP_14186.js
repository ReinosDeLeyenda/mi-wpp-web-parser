window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14186", {
  opcode: "OP_14186",
  guessedName: "CMSG_REQUEST_PLAYED_TIME",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const val = readU32(bytes, 0);
    const fields = [["Value / ID (Uint32)", `${val} (0x${val.toString(16).toUpperCase().padStart(8, "0")})`]];
    if (bytes.length >= 5) fields.push(["Flags (Uint8)", `0x${bytes[4].toString(16).toUpperCase().padStart(2, "0")} (${bytes[4]})`]);
    return {
      title: "CMSG_REQUEST_PLAYED_TIME [14186] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});

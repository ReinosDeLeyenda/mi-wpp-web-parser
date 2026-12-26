window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3338", {
  opcode: "OP_3338",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { bytesToBigInt64 } = window.WPP_AI_GUESS.helpers;
    const guidHex = "0x" + bytesToBigInt64(bytes.slice(0, 8)).toString(16).toUpperCase().padStart(16, "0");
    return {
      title: "OP_3338 [0x0D0A - CMSG Target/Action] (V5 / Build 16057)",
      consumed: `8 / ${bytes.length} bytes`,
      fields: [["Target GUID (Uint64)", guidHex]]
    };
  }
});

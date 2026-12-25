window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14318", {
  opcode: "OP_14318",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    let text = "";
    for (let i = 6; i < Math.min(bytes.length, 48); i++) {
      if (bytes[i] >= 32 && bytes[i] <= 126) text += String.fromCharCode(bytes[i]);
    }
    return {
      title: "CMSG_CLIENT_CAPS_REPORT [14318 / 0x37EE] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header ID", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`],
        ["Client Signature", text || "Binary"]
      ]
    };
  }
});
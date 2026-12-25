window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14076", {
  opcode: "OP_14076",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const token = readU32(bytes, 0);
    const payloadSize = readU32(bytes, 20);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(24));
    const cmds = (rawStr.match(/[A-Za-z0-9_.-]{5,}/g) || []).slice(0, 5);
    return {
      title: "CMSG_BATTLENET_REQUEST [14076 / 0x36FC] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Request Token", `${token}`],
        ["Protobuf Size", `${payloadSize} bytes`],
        ["BNet Command / Params", cmds.join(" | ") || "(Binary Protobuf)"]
      ]
    };
  }
});
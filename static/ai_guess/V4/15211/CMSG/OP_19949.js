window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19949", {
  opcode: "OP_19949",
  parse(bytes) {
    if (bytes.length < 2) return null;
    return {
      title: "CMSG_SHOWING_HELM_CLOAK [19949 / 0x4DED] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Show Helm", `${bytes[0]}`],
        ["Show Cloak", `${bytes[1]}`]
      ]
    };
  }
});
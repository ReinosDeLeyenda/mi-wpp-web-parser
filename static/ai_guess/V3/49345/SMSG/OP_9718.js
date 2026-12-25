window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9718", {
  opcode: "OP_9718",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g1 = readGuid128(bytes, 8);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(40));
    const bnetTag = (rawStr.match(/[A-Za-z0-9_.-]{6,}/) || ["None"])[0];
    return {
      title: "SMSG_PARTY_MEMBER_STATS [9718 / 0x25F6] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Leader / Member GUID", g1 ? g1.formatted : "Unknown"],
        ["BNet / Realm Identifier", bnetTag]
      ]
    };
  }
});
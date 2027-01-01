window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_22929", {
  opcode: "OP_22929",
  guessedName: "CMSG_CHAT_CHANNEL_UNSILENCE_ALL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Channel Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    let sEnd_11 = off; while (sEnd_11 < bytes.length && bytes[sEnd_11] !== 0) sEnd_11++;
    if (sEnd_12 >= bytes.length) return null;
    fields.push(["Player Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_13))]); off = sEnd_13 + 1;
    return {
      title: "CMSG_CHAT_CHANNEL_UNSILENCE_ALL [22929 / 0x5991] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});

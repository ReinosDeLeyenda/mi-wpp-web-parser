window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_1066", {
  opcode: "OP_1066",
  guessedName: "CMSG_CHAT_LEAVE_CHANNEL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Channel Id", ${readI32(bytes, off)}]); off += 4;
    let sEnd_10 = off; while (sEnd_10 < bytes.length && bytes[sEnd_10] !== 0) sEnd_10++;
    if (sEnd_11 >= bytes.length) return null;
    fields.push(["Channel Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_12))]); off = sEnd_12 + 1;
    return {
      title: "CMSG_CHAT_LEAVE_CHANNEL [1066 / 0x042A] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});

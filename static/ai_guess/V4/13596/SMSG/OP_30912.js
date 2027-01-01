window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_30912", {
  opcode: "OP_30912",
  guessedName: "SMSG_CHAT_SERVER_MESSAGE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Server Message DBC Id", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    let sEnd_10 = off; while (sEnd_10 < bytes.length && bytes[sEnd_10] !== 0) sEnd_10++;
    if (sEnd_11 >= bytes.length) return null;
    fields.push(["Message", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_12))]); off = sEnd_12 + 1;
    return {
      title: "SMSG_CHAT_SERVER_MESSAGE [30912 / 0x78C0] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});

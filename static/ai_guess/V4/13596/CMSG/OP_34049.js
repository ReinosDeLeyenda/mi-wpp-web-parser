window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_34049", {
  opcode: "OP_34049",
  guessedName: "CMSG_REQUEST_RATED_BG_INFO",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_REQUEST_RATED_BG_INFO [34049 / 0x8501] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});

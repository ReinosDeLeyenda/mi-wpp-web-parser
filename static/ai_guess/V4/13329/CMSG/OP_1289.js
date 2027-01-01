window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_1289", {
  opcode: "OP_1289",
  guessedName: "CMSG_CONNECT_TO_FAILED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Con", ${dv.getInt8(off)}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Serial", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_CONNECT_TO_FAILED [1289 / 0x0509] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});

window.WPP_AI_GUESS.register("V4", "15354", "CMSG", "OP_13088", {
  opcode: "OP_13088",
  guessedName: "CMSG_PLAYER_LOGIN",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_PLAYER_LOGIN [13088 / 0x3320] (V4 / Build 15354 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});

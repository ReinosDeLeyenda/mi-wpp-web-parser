window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_64", {
  opcode: "OP_64",
  guessedName: "CMSG_VIOLENCE_LEVEL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Level", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_VIOLENCE_LEVEL [64 / 0x0040] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});

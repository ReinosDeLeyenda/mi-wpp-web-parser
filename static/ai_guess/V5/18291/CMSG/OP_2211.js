window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_2211", {
  opcode: "OP_2211",
  guessedName: "CMSG_RANDOM_ROLL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Min", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Max", ${readI32(bytes, off)}]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["PartyIndex", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_RANDOM_ROLL [2211 / 0x08A3] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});

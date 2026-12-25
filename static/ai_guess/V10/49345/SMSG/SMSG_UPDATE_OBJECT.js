window.WPP_AI_GUESS.register("V10", "49345", "SMSG", "SMSG_UPDATE_OBJECT", {
  opcode: "SMSG_UPDATE_OBJECT",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU16, readU32 } = window.WPP_AI_GUESS.helpers;

    // Saltar opcode 0x27DA (DA 27) si viene incluido desde /api/packet-raw-hex
    let baseOff = 0;
    if (bytes[0] === 0xDA && bytes[1] === 0x27) {
      baseOff = (bytes[2] === 0x00 && bytes[3] === 0x00) ? 4 : 2;
    }
    const buf = baseOff > 0 ? bytes.slice(baseOff) : bytes;
    if (buf.length < 10) return null;

    // En Dragonflight (V10 / 49345), el orden de cabecera es NumObj (uint32) seguido de MapID (uint16)
    const numObj = readU32(buf, 0);
    const mapId = readU16(buf, 4);

    // Extraer los ultimos 4 bytes (o 2 bytes si el paquete acaba con footer corto)
    const footer4 = readU32(buf, buf.length - 4);
    const hex4 = Array.from(buf.slice(buf.length - 4)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    const footer2 = readU16(buf, buf.length - 2);
    const hex2 = Array.from(buf.slice(buf.length - 2)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");

    const fields = [
      ["NumObj (Update Count)", `${numObj}`],
      ["Map ID", `${mapId}`],
      ["Trailing Footer (Last 4B)", `${footer4} (0x${footer4.toString(16).toUpperCase().padStart(8, "0")} | ${hex4})`],
      ["Trailing Short (Last 2B)", `${footer2} (0x${footer2.toString(16).toUpperCase().padStart(4, "0")} | ${hex2})`]
    ];

    return {
      title: "SMSG_UPDATE_OBJECT (V10 / Build 49345)",
      consumed: `${buf.length} / ${buf.length} bytes`,
      fields
    };
  }
});

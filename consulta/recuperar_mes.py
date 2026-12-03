from datetime import datetime, timedelta, timezone
from pprint import pprint

from radar import Radar
from servicos import Formatador


HORAS_CONSULTA_UTC = (0, 5, 10, 15, 20, 23)


def main(agora: datetime | None = None) -> None:
    """Reconsulta os horários do primeiro dia do mês até o momento atual."""
    agora = (agora or datetime.now(timezone.utc)).astimezone(timezone.utc)
    frames_por_radar: dict[str, list[str]] = {}

    for dia in range(1, agora.day + 1):
        consultas_do_dia = 0
        for hora in HORAS_CONSULTA_UTC:
            data_hora = datetime(
                agora.year,
                agora.month,
                dia,
                hora,
                tzinfo=timezone.utc,
            )
            if data_hora > agora:
                continue

            consulta = Radar.API(
                data_hora,
                anima=9 if hora == 23 else 15 if hora else None,
            )
            Formatador.atualizar_dicionario(frames_por_radar, consulta.frames)
            consultas_do_dia += 1

        print(f"Dia {dia:02d}: {consultas_do_dia} consultas concluídas.")

    if not frames_por_radar:
        raise RuntimeError("A consulta do mês não retornou frames para salvar.")

    indisponibilidades = Formatador.analisar_indisponibilidades(
        frames_por_radar
    )
    print("Indisponibilidades identificadas:")
    pprint(indisponibilidades)

    arquivos = Formatador.salvar_disponibilidades_json(frames_por_radar)
    mes_atual = agora.strftime("%Y-%m")
    arquivos_mes = [arquivo for arquivo in arquivos if arquivo.stem == mes_atual]
    if not arquivos_mes:
        raise RuntimeError(
            f"A consulta não atualizou o arquivo banco/{mes_atual}.json."
        )

    print("Arquivo mensal atualizado:")
    pprint([str(arquivo) for arquivo in arquivos_mes])


if __name__ == "__main__":
    main()
